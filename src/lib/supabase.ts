import { createClient } from "@supabase/supabase-js";

function cleanEnvValue(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.trim().replace(/^["']|["']$/g, "").trim();
}

const runtimeSupabaseConfig =
  typeof window !== "undefined"
    ? ((window as any).__HITECH_SUPABASE__ as { url?: string; anonKey?: string } | undefined)
    : undefined;

const rawSupabaseUrl =
  (import.meta as any).env?.VITE_SUPABASE_URL ||
  runtimeSupabaseConfig?.url ||
  (typeof process !== "undefined" && (process.env?.VITE_SUPABASE_URL || process.env?.SUPABASE_URL)) ||
  "";
const rawSupabaseAnonKey =
  (import.meta as any).env?.VITE_SUPABASE_ANON_KEY ||
  runtimeSupabaseConfig?.anonKey ||
  (typeof process !== "undefined" && (process.env?.VITE_SUPABASE_ANON_KEY || process.env?.SUPABASE_ANON_KEY)) ||
  "";

const supabaseUrl = cleanEnvValue(rawSupabaseUrl).replace(/\/+$/, "");
const supabaseAnonKey = cleanEnvValue(rawSupabaseAnonKey);

const isValidHttpUrl = (val: string) => /^https?:\/\/[^/\s]+/i.test(val);
export const isSupabaseConfigured = isValidHttpUrl(supabaseUrl) && Boolean(supabaseAnonKey);

if (!isSupabaseConfigured) {
  console.warn("Supabase credentials missing or invalid. Please set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your environment.");
}

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : createClient("https://unconfigured.invalid", "unconfigured", {
      global: {
        fetch: async () => {
          throw new TypeError("Failed to fetch");
        },
      },
    });

const CLIENT_ID = "hitech";

// Helper to convert base64 to Blob for storage uploads
export async function base64ToBlob(base64: string): Promise<Blob> {
  const res = await fetch(base64);
  return await res.blob();
}

// Upload file to server '/api/upload' or 'hitech-images' public bucket with resilient optimized data URL fallback
export async function uploadToSupabaseStorage(fileOrBlob: File | Blob, originalName?: string): Promise<string> {
  // 1. Direct Server Endpoint Upload (Stores in /uploads/ or Vercel Blob)
  try {
    const formData = new FormData();
    if (fileOrBlob instanceof File) {
      formData.append("file", fileOrBlob);
    } else {
      formData.append("file", fileOrBlob, originalName || `upload-${Date.now()}.jpg`);
    }

    const res = await fetch("/api/upload", {
      method: "POST",
      body: formData
    });

    if (res.ok) {
      const data = await res.json();
      if (data && data.url) {
        const fullUrl = data.url.startsWith("http") || data.url.startsWith("data:") 
          ? data.url 
          : `${typeof window !== "undefined" ? window.location.origin : ""}${data.url}`;
        return fullUrl;
      }
    }
  } catch (err) {
    console.warn("Direct /api/upload failed, trying Supabase storage fallback:", err);
  }

  // 2. Supabase Storage Upload (if configured)
  try {
    let ext = "jpg";
    if (fileOrBlob instanceof File) {
      const parts = fileOrBlob.name.split(".");
      if (parts.length > 1) ext = parts[parts.length - 1];
    } else if (fileOrBlob.type) {
      const parts = fileOrBlob.type.split("/");
      if (parts.length > 1) ext = parts[1];
    }

    const uniqueName = `upload-${Date.now()}-${Math.random().toString(36).substring(7)}.${ext}`;
    
    const { error } = await supabase.storage
      .from("hitech-images")
      .upload(uniqueName, fileOrBlob, {
        cacheControl: "3600",
        upsert: true,
      });

    if (!error) {
      const { data: { publicUrl } } = supabase.storage
        .from("hitech-images")
        .getPublicUrl(uniqueName);
      if (publicUrl) return publicUrl;
    }
  } catch (err) {
    console.warn("Supabase storage upload fallback triggered:", err);
  }

  // Resilient fallback: Convert to compressed Data URL (compact 800px max)
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const rawDataUrl = event.target?.result as string;
      if (!rawDataUrl) {
        reject(new Error("Unable to read file content"));
        return;
      }

      if (typeof window !== "undefined" && typeof Image !== "undefined") {
        const img = new Image();
        img.onload = () => {
          try {
            const canvas = document.createElement("canvas");
            const MAX_DIM = 1200;
            let width = img.width;
            let height = img.height;
            if (width > height && width > MAX_DIM) {
              height = Math.round((height * MAX_DIM) / width);
              width = MAX_DIM;
            } else if (height > MAX_DIM) {
              width = Math.round((width * MAX_DIM) / height);
              height = MAX_DIM;
            }
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext("2d");
            if (ctx) {
              ctx.drawImage(img, 0, 0, width, height);
              resolve(canvas.toDataURL("image/jpeg", 0.85));
              return;
            }
          } catch (e) {}
          resolve(rawDataUrl);
        };
        img.onerror = () => resolve(rawDataUrl);
        img.src = rawDataUrl;
      } else {
        resolve(rawDataUrl);
      }
    };
    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(fileOrBlob);
  });
}

export async function fetchHubletAds() {
  const { data, error } = await supabase
    .from("client_channels")
    .select("website")
    .eq("client_id", "hublet_ads")
    .single();

  if (error) {
    if (error.code !== "PGRST116") {
      console.error("Fetch hublet_ads error:", error);
    }
    return [];
  }
  
  if (data?.website) {
    try {
      return JSON.parse(data.website);
    } catch (e) {
      console.error("Parse hublet_ads error:", e);
      return [];
    }
  }
  return [];
}

export async function addHubletAd(ad: any) {
  const currentAds = await fetchHubletAds();
  const newAd = ad.id ? ad : { ...ad, id: "ad-" + Date.now() + Math.floor(Math.random() * 1000) };
  const updatedAds = [...currentAds, newAd];
  
  const { error } = await supabase
    .from("client_channels")
    .upsert({ client_id: "hublet_ads", website: JSON.stringify(updatedAds) }, { onConflict: "client_id" });

  if (error) {
    console.error("Insert hublet_ads error:", error);
    throw error;
  }
}

export async function toggleHubletAd(id: string, active: boolean) {
  const currentAds = await fetchHubletAds();
  const updatedAds = currentAds.map((ad: any) => ad.id === id ? { ...ad, active } : ad);
  
  const { error } = await supabase
    .from("client_channels")
    .upsert({ client_id: "hublet_ads", website: JSON.stringify(updatedAds) }, { onConflict: "client_id" });

  if (error) {
    console.error("Update hublet_ads error:", error);
    throw error;
  }
}

export async function incrementHubletAdClick(id: string) {
  const currentAds = await fetchHubletAds();
  const updatedAds = currentAds.map((ad: any) => ad.id === id ? { ...ad, clickCount: (ad.clickCount || 0) + 1 } : ad);
  
  const { error } = await supabase
    .from("client_channels")
    .upsert({ client_id: "hublet_ads", website: JSON.stringify(updatedAds) }, { onConflict: "client_id" });

  if (error) {
    console.error("Increment hublet_ads click error:", error);
    throw error;
  }
}

// Products operations
export async function fetchProducts() {
  const { data, error } = await supabase
    .from("products")
    .select("*")
    .eq("client_id", CLIENT_ID)
    .order("row_number", { ascending: true });

  if (error) {
    console.error("Fetch products error:", error);
    throw error;
  }
  return data;
}

export async function insertProduct(product: any) {
  const { id, ...rest } = product; // Never supply custom id values, let identity column assign it
  
  const sanitized = { ...rest };
  if ("product_code" in sanitized) {
    const code = sanitized.product_code;
    if (typeof code === "string") {
      const trimmed = code.trim();
      if (trimmed === "" || trimmed === "-" || trimmed === "—") {
        sanitized.product_code = null;
      } else {
        sanitized.product_code = trimmed;
      }
    } else if (code === undefined || code === null) {
      sanitized.product_code = null;
    }
  }

  const { data, error } = await supabase
    .from("products")
    .insert([{ ...sanitized, client_id: CLIENT_ID }])
    .select()
    .single();

  if (error) {
    console.error("Insert product error:", error);
    throw error;
  }
  return data;
}

export async function updateProduct(productId: any, updates: any = {}) {
  console.log('RUNNING VERSION 2 - TIMESTAMP: 2026-07-12T05:12:15-07:00');
  console.log('updateProduct called with productId:', productId, 'updates:', JSON.stringify(updates));
  const { id: _, created_at, updated_at, ...rest } = updates;
  
  // Cast boolean fields safely to prevent Postgres string-to-boolean cast errors
  const booleanFields = [
    "assurance_layer",
    "laggard_layer",
    "show_in_display_room",
    "show_in_gallery",
    "show_in_showroom",
    "show_in_seasonal_promo",
    "show_in_sale_room",
    "show_in_workbook_room",
    "is_featured",
    "needs_verification",
    "floor_display",
    "members_only",
    "is_draft"
  ];
  
  const sanitizedUpdates = { ...rest };
  if ("product_code" in sanitizedUpdates) {
    const code = sanitizedUpdates.product_code;
    if (typeof code === "string") {
      const trimmed = code.trim();
      if (trimmed === "" || trimmed === "-" || trimmed === "—") {
        sanitizedUpdates.product_code = null;
      } else {
        sanitizedUpdates.product_code = trimmed;
      }
    } else if (code === undefined || code === null) {
      sanitizedUpdates.product_code = null;
    }
  }

  for (const field of booleanFields) {
    if (field in sanitizedUpdates) {
      const val = sanitizedUpdates[field];
      if (typeof val === "string") {
        sanitizedUpdates[field] = val.toLowerCase() === "yes" || val.toLowerCase() === "true";
      } else if (val === null || val === undefined) {
        sanitizedUpdates[field] = false;
      } else {
        sanitizedUpdates[field] = Boolean(val);
      }
    }
  }

  if ("row_number" in sanitizedUpdates) {
    const val = sanitizedUpdates.row_number;
    if (val === "" || val === null || val === undefined) {
      delete sanitizedUpdates.row_number;
    } else {
      const num = Number(val);
      if (isNaN(num)) {
        delete sanitizedUpdates.row_number;
      } else {
        sanitizedUpdates.row_number = num;
      }
    }
  }

  let realId: any = null;
  const isNumeric = productId && !isNaN(Number(productId));
  
  if (!isNumeric) {
    // Non-numeric ID (like def-0, csv-131, imp-5). Attempt to find existing product by product_code or row_number
    if (sanitizedUpdates.product_code) {
      const { data } = await supabase
        .from("products")
        .select("id")
        .eq("client_id", CLIENT_ID)
        .eq("product_code", sanitizedUpdates.product_code)
        .limit(1);
      if (data && data.length > 0) {
        realId = data[0].id;
      }
    }
    
    if (!realId && updates.row_number && !isNaN(Number(updates.row_number))) {
      const { data } = await supabase
        .from("products")
        .select("id")
        .eq("client_id", CLIENT_ID)
        .eq("row_number", Number(updates.row_number))
        .limit(1);
      if (data && data.length > 0) {
        realId = data[0].id;
      }
    }
  } else {
    realId = Number(productId);
  }

  console.log('Resolved realId:', realId, 'isNumeric:', isNumeric);

  if (realId) {
    const { data, error } = await supabase
      .from("products")
      .update(sanitizedUpdates)
      .eq("id", realId)
      .eq("client_id", CLIENT_ID)
      .select();

    if (error) {
      console.error("Update product error object:", JSON.stringify(error));
      console.error("Update product error text:", error.message || error.code || error);
      throw new Error(`Update product failed: ${error.message || error.code || JSON.stringify(error)}`);
    }

    if (data && data.length > 0) {
      return data[0];
    } else {
      console.log(`Product with ID ${realId} not found during update, inserting instead...`);
      const { data: insertData, error: insertError } = await supabase
        .from("products")
        .insert([{ ...sanitizedUpdates, client_id: CLIENT_ID }])
        .select();

      if (insertError) {
        console.error("Insert product fallback error object:", JSON.stringify(insertError));
        console.error("Insert product fallback error text:", insertError.message || insertError.code || insertError);
        throw new Error(`Insert fallback failed: ${insertError.message || insertError.code || JSON.stringify(insertError)}`);
      }
      return insertData?.[0] || null;
    }
  } else {
    // Fallback: If we didn't find any matching product, insert it as a new product
    console.log("No product match found for non-numeric id, inserting as new product...");
    const { data, error } = await supabase
      .from("products")
      .insert([{ ...sanitizedUpdates, client_id: CLIENT_ID }])
      .select();

    if (error) {
      console.error("Insert product fallback error object:", JSON.stringify(error));
      console.error("Insert product fallback error text:", error.message || error.code || error);
      throw new Error(`Insert failed: ${error.message || error.code || JSON.stringify(error)}`);
    }
    return data?.[0] || null;
  }
}

export async function deleteProduct(productId: any) {
  const { error } = await supabase
    .from("products")
    .delete()
    .eq("id", productId)
    .eq("client_id", CLIENT_ID);

  if (error) {
    console.error("Delete product error:", error);
    throw error;
  }
}

// Invoices & Invoice Items operations
export async function fetchInvoices() {
  const { data, error } = await supabase
    .from("invoices")
    .select(`
      *,
      invoice_items (*)
    `)
    .eq("client_id", CLIENT_ID)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Fetch invoices error:", error);
    throw error;
  }
  return data;
}

export async function insertInvoice(invoice: any, items: any[]) {
  const { id, ...invoiceRest } = invoice;
  const { data: insertedInvoice, error: invError } = await supabase
    .from("invoices")
    .insert([{ ...invoiceRest, client_id: CLIENT_ID }])
    .select()
    .single();

  if (invError) {
    console.error("Insert invoice error:", invError);
    throw invError;
  }

  if (items && items.length > 0) {
    const formattedItems = items.map(item => {
      const { id, ...itemRest } = item;
      return {
        ...itemRest,
        invoice_id: insertedInvoice.id
      };
    });

    const { error: itemsError } = await supabase
      .from("invoice_items")
      .insert(formattedItems);

    if (itemsError) {
      console.error("Insert invoice items error:", itemsError);
      throw itemsError;
    }
  }

  return insertedInvoice;
}

export async function updateInvoiceStatus(invoiceId: any, status: string) {
  const { data, error } = await supabase
    .from("invoices")
    .update({ status })
    .eq("id", invoiceId)
    .eq("client_id", CLIENT_ID)
    .select()
    .single();

  if (error) {
    console.error("Update invoice error:", error);
    throw error;
  }
  return data;
}

// Support Tickets operations (repairs + gm_escalation)
export async function fetchSupportTickets() {
  const { data, error } = await supabase
    .from("support_tickets")
    .select("*")
    .eq("client_id", CLIENT_ID)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Fetch support tickets error:", error);
    throw error;
  }
  return data;
}

export async function insertSupportTicket(ticket: any) {
  const { id, ...rest } = ticket;
  const { data, error } = await supabase
    .from("support_tickets")
    .insert([{ ...rest, client_id: CLIENT_ID }])
    .select()
    .single();

  if (error) {
    console.error("Insert support ticket error:", error);
    throw error;
  }
  return data;
}

export async function updateSupportTicketStatus(ticketId: any, status: string) {
  const { data, error } = await supabase
    .from("support_tickets")
    .update({ status })
    .eq("id", ticketId)
    .eq("client_id", CLIENT_ID)
    .select()
    .single();

  if (error) {
    console.error("Update support ticket error:", error);
    throw error;
  }
  return data;
}

// Pickup Scheduler operations
export async function fetchPickupSlots() {
  const { data, error } = await supabase
    .from("pickup_scheduler")
    .select("*")
    .eq("client_id", CLIENT_ID)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Fetch pickup slots error:", error);
    throw error;
  }
  return data;
}

export async function insertPickupSlot(slot: any) {
  const { id, ...rest } = slot;
  const { data, error } = await supabase
    .from("pickup_scheduler")
    .insert([{ ...rest, client_id: CLIENT_ID }])
    .select()
    .single();

  if (error) {
    console.error("Insert pickup slot error:", error);
    throw error;
  }
  return data;
}

export async function updatePickupSlotStatus(slotId: any, status: string) {
  const { data, error } = await supabase
    .from("pickup_scheduler")
    .update({ status })
    .eq("id", slotId)
    .eq("client_id", CLIENT_ID)
    .select()
    .single();

  if (error) {
    console.error("Update pickup slot status error:", error);
    throw error;
  }
  return data;
}

// Feedback operations
export async function fetchFeedback() {
  const { data, error } = await supabase
    .from("client_feedback")
    .select("*")
    .eq("client_id", CLIENT_ID)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Fetch feedback error:", error);
    throw error;
  }
  return data;
}

export async function insertFeedback(feedback: any) {
  const { id, ...rest } = feedback;
  const { data, error } = await supabase
    .from("client_feedback")
    .insert([{ ...rest, client_id: CLIENT_ID }])
    .select()
    .single();

  if (error) {
    console.error("Insert feedback error:", error);
    throw error;
  }
  return data;
}

// Client channels operations
export async function saveStorefrontBanner(url: string) {
  const { data, error } = await supabase
    .from("client_channels")
    .upsert({ client_id: "hitech_banner", website: url }, { onConflict: "client_id" })
    .select()
    .single();

  if (error) {
    console.error("Save banner error:", error);
    throw error;
  }
  return data;
}

export async function fetchStorefrontBanner() {
  const { data, error } = await supabase
    .from("client_channels")
    .select("website")
    .eq("client_id", "hitech_banner")
    .single();

  if (error) {
    return null;
  }
  return data?.website || null;
}

export async function fetchStorefrontPresets() {
  const { data, error } = await supabase
    .from("client_channels")
    .select("client_id, website")
    .in("client_id", ["hitech_preset_1", "hitech_preset_2", "hitech_preset_3"]);

  if (error || !data) {
    return [];
  }
  return data;
}

export async function fetchActiveStorePresets(): Promise<string | null> {
  const { data, error } = await supabase
    .from("hitech_store_settings")
    .select("active_preset")
    .eq("client_id", CLIENT_ID)
    .maybeSingle();

  if (error) {
    console.error("Fetch active_preset error:", error);
    throw error;
  }

  const val = (data as any)?.active_preset;
  return typeof val === "string" ? val : null;
}

export async function saveActiveStorePresets(activePresetCsv: string): Promise<{ active_preset: string }> {
  const cleanValue = activePresetCsv.trim();

  // Check if the settings row already exists so we only ever write active_preset
  const { data: existing, error: selectError } = await supabase
    .from("hitech_store_settings")
    .select("client_id")
    .eq("client_id", CLIENT_ID)
    .maybeSingle();

  if (selectError) {
    console.error("Check hitech_store_settings error:", selectError);
    throw selectError;
  }

  if (existing) {
    const { data: updated, error: updateError } = await supabase
      .from("hitech_store_settings")
      .update({ active_preset: cleanValue })
      .eq("client_id", CLIENT_ID)
      .select("active_preset")
      .single();

    if (updateError) {
      console.error("Update active_preset error:", updateError);
      throw updateError;
    }

    return { active_preset: String((updated as any)?.active_preset ?? cleanValue) };
  }

  const { data: inserted, error: insertError } = await supabase
    .from("hitech_store_settings")
    .insert([{ client_id: CLIENT_ID, active_preset: cleanValue }])
    .select("active_preset")
    .single();

  if (insertError) {
    console.error("Insert active_preset error:", insertError);
    throw insertError;
  }

  return { active_preset: String((inserted as any)?.active_preset ?? cleanValue) };
}

export async function saveStorefrontPreset(presetId: string, url: string) {
  const { data, error } = await supabase
    .from("client_channels")
    .upsert({ client_id: presetId, website: url }, { onConflict: "client_id" })
    .select()
    .single();

  if (error) {
    console.error("Save preset error:", error);
    throw error;
  }
  return data;
}

export async function saveThemeSettings(settings: string) {
  const { data, error } = await supabase
    .from("client_channels")
    .upsert({ client_id: "hitech_theme", website: settings }, { onConflict: "client_id" })
    .select()
    .single();

  if (error) {
    console.error("Save theme error:", error);
    throw error;
  }
  return data;
}

export async function fetchThemeSettings() {
  const { data, error } = await supabase
    .from("client_channels")
    .select("website")
    .eq("client_id", "hitech_theme")
    .single();

  if (error) {
    return null;
  }
  return data?.website || null;
}

export async function saveCompanyLogo(url: string) {
  const { data, error } = await supabase
    .from("client_channels")
    .upsert({ client_id: "hitech_logo", website: url }, { onConflict: "client_id" })
    .select()
    .single();

  if (error) {
    console.error("Save logo error:", error);
    throw error;
  }
  return data;
}

export async function fetchCompanyLogo() {
  const { data, error } = await supabase
    .from("client_channels")
    .select("website")
    .eq("client_id", "hitech_logo")
    .single();

  if (error) {
    return null;
  }
  return data?.website || null;
}

export async function fetchClientChannels() {
  const { data, error } = await supabase
    .from("client_channels")
    .select("*")
    .eq("client_id", CLIENT_ID)
    .single();

  if (error) {
    console.error("Fetch client channels error:", error);
    throw error;
  }
  return data;
}

export async function updateClientChannels(updates: any) {
  const { id, created_at, updated_at, ...rest } = updates;
  const { data, error } = await supabase
    .from("client_channels")
    .update(rest)
    .eq("client_id", CLIENT_ID)
    .select()
    .single();

  if (error) {
    console.error("Update client channels error:", error);
    throw error;
  }
  return data;
}

// Automatically seed default product data into Supabase products table if empty
export async function seedProductsIfEmpty(initialProducts: any[], initialSolarProducts: any[], defaultCsvData?: any[]) {
  try {
    const { data: countCheck, error: countErr } = await supabase
      .from("products")
      .select("id")
      .eq("client_id", CLIENT_ID);

    if (countErr) {
      console.error("Error checking product count for seed:", countErr);
      return;
    }

    if (countCheck && countCheck.length >= 100) {
      console.log(`Products table already has full hitech data (${countCheck.length} rows). Skipping seed.`);
      return;
    }

    if (countCheck && countCheck.length > 0) {
      console.log(`Partial or old data found (${countCheck.length} rows). Cleaning up before fresh full seed...`);
      const { error: cleanErr } = await supabase
        .from("products")
        .delete()
        .eq("client_id", CLIENT_ID);
      if (cleanErr) {
        console.error("Clean up failed:", cleanErr);
        return;
      }
    }

    console.log("Seeding products table with all defaults (including CSV)...");
    const rowsToInsert: any[] = [];

    // Map PRODUCTS
    initialProducts.forEach((p, idx) => {
      let prodCode: string | null = (p.pn || "").trim();
      if (!prodCode || prodCode === "—" || prodCode === "-") {
        prodCode = null;
      }

      rowsToInsert.push({
        client_id: CLIENT_ID,
        row_number: p.displayOrder ? Number(p.displayOrder) : idx + 1,
        brand: p.brand || "HITECH",
        product_code: prodCode,
        category: p.cat || "laptops",
        description_headline: p.n || "Imported Product",
        description_bullets: p.bullets || p.desc || "",
        technical_specs: p.sp || "",
        price: p.price || "CALL",
        original_price: p.price || "CALL",
        discounted_price: p.price || "CALL",
        assurance_layer: p.assuranceLayer || "No",
        assurance_text: p.assuranceText || "",
        laggard_layer: p.laggardLayer || "No",
        laggard_promo_text: p.laggardPromoText || "",
        show_in_showroom: true,
        show_in_gallery: true,
        show_in_display_room: p.floorDisplay === "Yes" || p.floorDisplay === "true" || false,
        show_in_seasonal_promo: p.newp === true || p.newp === "true",
        show_in_sale_room: p.promo === true || p.promo === "true",
        main_image_url: p.imgManual || "",
        front_image_url: p.imgFront || "",
        side_image_url: p.imgSide || "",
        back_image_url: p.imgBack || "",
        top_image_url: p.imgTop || "",
        video_url: p.imgVideo || "",
        stock_status: p.stock || "In Stock",
        staff_notes: p.staffNotes || "",
        search_keywords: p.searchKeywords || "",
        color_variant: p.color || "",
        needs_verification: p.needsVerification === "Yes" || p.needsVerification === "true",
        floor_display: p.floorDisplay === "Yes" || p.floorDisplay === "true",
        extra_details: p.desc || ""
      });
    });

    // Map SOLAR_PRODUCTS
    initialSolarProducts.forEach((p, idx) => {
      rowsToInsert.push({
        client_id: CLIENT_ID,
        row_number: idx + 1000,
        brand: p.brand || "Generic",
        product_code: null,
        category: p.cat ? p.cat.toLowerCase() : "solar",
        description_headline: p.n || "Solar Product",
        description_bullets: p.desc || "",
        technical_specs: p.sp || "",
        price: p.price || "CALL",
        original_price: p.price || "CALL",
        discounted_price: p.price || "CALL",
        show_in_showroom: true,
        show_in_gallery: true,
        show_in_display_room: false,
        show_in_seasonal_promo: false,
        show_in_sale_room: false,
        main_image_url: "",
        stock_status: "In Stock",
        extra_details: p.desc || ""
      });
    });

    // Map DEFAULT_CSV_DATA
    if (defaultCsvData && defaultCsvData.length > 0) {
      defaultCsvData.forEach((p, idx) => {
        let prodCode: string | null = (p.productCode || "").trim();
        if (!prodCode || prodCode === "—" || prodCode === "-") {
          prodCode = null;
        }

        const catLower = (p.category || "").toLowerCase();
        let mappedCat = "laptops";
        if (catLower.includes("laptop")) mappedCat = "laptops";
        else if (catLower.includes("battery")) mappedCat = "tubular battery";
        else if (catLower.includes("inverter")) mappedCat = "inverters";

        rowsToInsert.push({
          client_id: CLIENT_ID,
          row_number: p.displayOrder ? Number(p.displayOrder) : idx + 2000,
          brand: p.brand || "HITECH",
          product_code: prodCode,
          category: mappedCat,
          description_headline: `${p.brand} ${p.category}`.trim(),
          description_bullets: p.bullets || "",
          technical_specs: p.specs || "",
          price: p.price || "CALL",
          original_price: p.price || "CALL",
          discounted_price: p.price || "CALL",
          assurance_layer: "No",
          assurance_text: "",
          laggard_layer: "No",
          laggard_promo_text: "",
          show_in_showroom: true,
          show_in_gallery: true,
          show_in_display_room: false,
          show_in_seasonal_promo: false,
          show_in_sale_room: false,
          main_image_url: "",
          stock_status: p.stockStatus || "In Stock",
          extra_details: p.description || ""
        });
      });
    }

    // Insert batch wise
    const batchSize = 50;
    for (let i = 0; i < rowsToInsert.length; i += batchSize) {
      const chunk = rowsToInsert.slice(i, i + batchSize);
      const { error: insertErr } = await supabase
        .from("products")
        .insert(chunk);
      if (insertErr) {
        console.error("Error inserting seed chunk:", insertErr);
      }
    }

    console.log("Seeding complete successfully!");
  } catch (err) {
    console.error("Error seeding products table:", err);
  }
}


// ==========================================
// HUBALLY & HUBTENANT DATA MODELS
// ==========================================
export interface HubAlly {
  id: string;
  ally_name: string;
  business_type: string;
  description: string;
  logo_or_photo: string;
  contact_info: any;
  external_link: string;
  referral_code: string;
  status: string; // 'active' | 'inactive'
  date_added: string;
  // Locally tracked metrics
  referral_count?: number; 
}

export interface HubTenant {
  id: string;
  tenant_name: string;
  description: string;
  category: string;
  photos: string[];
  contact_info: {
    owner_name?: string;
    phone?: string;
    whatsapp?: string;
    email?: string;
    address?: string;
    location?: string;
    facebook?: string;
    trial_days?: number;
    trial_status?: string;
    review_date?: string;
    no_price_mode?: boolean;
    custom_gallery_only?: boolean;
    is_affiliate_only?: boolean;
    hitech_whatsapp?: string;
  };
  invoicing_enabled: boolean;
  referral_code: string;
  assigned_by?: string; // 'master' | 'manager'
  commission_rate?: number; // e.g. 1.00
  pixel_id?: string;
  status: string; // 'active' | 'inactive' | 'trial'
  date_added: string;
  // Traffic metrics
  referral_entries?: number;
  discovery_entries?: number;
}

export interface HubTenantProduct {
  id: string;
  tenant_id: string;
  product_name: string;
  price: number | null; // nullable — "Price on request" if blank/0
  unit?: string; // piece, cup, kg, bundle, pack, litre
  description?: string;
  photo_url?: string;
  photos?: string[];
  category?: string;
  in_stock: boolean;
  date_added?: string;
  updated_at?: string;
}

export interface HubTenantOrder {
  id: string;
  tenant_id: string;
  tenant_name?: string;
  product_id?: string;
  product_name: string;
  quantity: number;
  unit: string;
  unit_price: number | null;
  total_amount: number;
  customer_name: string;
  customer_phone: string;
  delivery: boolean;
  delivery_address?: string;
  notes?: string;
  status: "New" | "Processing" | "Completed";
  created_at: string;
}

export interface HubTenantCommission {
  id: string;
  tenant_id: string;
  tenant_name?: string;
  invoice_reference: string;
  customer_name?: string;
  sale_amount: number;
  commission_rate_applied: number;
  commission_amount: number;
  status: "Pending" | "Paid" | "Reversed";
  logged_by_staff?: string;
  reversed_by?: string;
  reversed_at?: string;
  reversal_reason?: string;
  created_at?: string;
}

export interface MasterTenantNotification {
  id: string;
  tenant_id: string;
  tenant_name: string;
  referral_code: string;
  created_by: string; // 'manager'
  acknowledged: boolean;
  created_at?: string;
}

// Fallback logic helper with infallible localStorage cache
function getLocalItem<T>(key: string): T | null {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      const val = window.localStorage.getItem(`hitech_${key}`);
      return val ? JSON.parse(val) : null;
    }
  } catch (e) {}
  return null;
}

function setLocalItem(key: string, payload: any) {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      window.localStorage.setItem(`hitech_${key}`, JSON.stringify(payload));
    }
  } catch (e) {}
}

async function readFallback(client_id: string) {
  // First try local cache for instant zero-latency retrieval
  const local = getLocalItem(client_id);

  try {
    const { data, error } = await supabase.from("client_channels").select("website").eq("client_id", client_id).single();
    if (!error && data?.website) {
      const parsed = JSON.parse(data.website);
      if (parsed) {
        setLocalItem(client_id, parsed);
        return parsed;
      }
    }
  } catch(e) {}

  if (local && Array.isArray(local) && local.length > 0) {
    return local;
  }
  return local || [];
}

async function writeFallback(client_id: string, payload: any) {
  // Write to localStorage immediately so no updates are ever lost
  setLocalItem(client_id, payload);
  try {
    await supabase.from("client_channels").upsert({ client_id, website: JSON.stringify(payload) }, { onConflict: "client_id" });
  } catch (e) {}
}

export async function fetchHubAllies(): Promise<HubAlly[]> {
  try {
    const { data, error } = await supabase.from("hublet_allies").select("*");
    if (!error && data) return data as HubAlly[];
  } catch (e) {}
  return await readFallback("hublet_allies_fallback") as HubAlly[];
}

export async function saveHubAlly(ally: HubAlly) {
  try {
    const { error } = await supabase.from("hublet_allies").upsert(ally);
    if (!error) return;
  } catch (e) {}
  
  // Fallback
  const current = await readFallback("hublet_allies_fallback") as HubAlly[];
  const updated = current.filter(a => a.id !== ally.id);
  updated.push(ally);
  await writeFallback("hublet_allies_fallback", updated);
}

export async function deleteHubAlly(id: string) {
  try { await supabase.from("hublet_allies").delete().eq("id", id); } catch(e) {}
  const current = await readFallback("hublet_allies_fallback") as HubAlly[];
  await writeFallback("hublet_allies_fallback", current.filter(a => a.id !== id));
}

// 30 Generic Mockup Placeholders for Tenant Photo Slots
export const DEFAULT_30_SLOT_MOCKUPS: string[] = [
  "https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1472851294608-062f824d29cc?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1583947215259-38e31be8751f?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1509391366360-2e959784a276?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1508514177221-188b1cf16e9d?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1592833159155-c62df1b65634?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1546868871-7041f2a55e12?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1585386959984-a4155224a1ad?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1560343090-f0409e92791a?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1511556532299-8f662fc26c06?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1491553895911-0055eca6402d?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1576426863848-c21f53c60b19?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1550745165-9bc0b252726f?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1531297484001-80022131f5a1?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=800&q=80"
];

// Helper to ensure tenant always has exactly 30 photo slots pre-filled with mockups
export function ensure30PhotoSlots(photos?: string[]): string[] {
  const existing = Array.isArray(photos) ? photos : [];
  const result: string[] = [];
  for (let i = 0; i < 30; i++) {
    if (existing[i] && typeof existing[i] === "string" && existing[i].trim() !== "") {
      result.push(existing[i]);
    } else {
      result.push(DEFAULT_30_SLOT_MOCKUPS[i] || DEFAULT_30_SLOT_MOCKUPS[0]);
    }
  }
  return result;
}

export function isNoPriceTenant(tenant?: HubTenant | null): boolean {
  if (!tenant) return false;
  const code = (tenant.referral_code || "").trim().toUpperCase();
  return code === "SHEMAU01" || Boolean(tenant.contact_info?.no_price_mode);
}

export function isCustomGalleryOnlyTenant(tenant?: HubTenant | null): boolean {
  if (!tenant) return false;
  const code = (tenant.referral_code || "").trim().toUpperCase();
  return code === "SHEMAU01" || Boolean(tenant.contact_info?.custom_gallery_only);
}

export function ensureEmpty30PhotoSlots(photos?: string[]): string[] {
  const existing = Array.isArray(photos) ? photos : [];
  const result: string[] = [];
  for (let i = 0; i < 30; i++) {
    const val = existing[i];
    if (val && typeof val === "string" && val.trim() !== "" && !DEFAULT_30_SLOT_MOCKUPS.includes(val)) {
      result.push(val.trim());
    } else {
      result.push("");
    }
  }
  return result;
}

export function ensureTenantGallerySlots(tenant?: Partial<HubTenant> | null, photos?: string[]): string[] {
  if (tenant && (isCustomGalleryOnlyTenant(tenant as HubTenant) || Boolean(tenant.contact_info?.is_affiliate_only))) {
    return ensureEmpty30PhotoSlots(photos);
  }
  return ensure30PhotoSlots(photos);
}

export function getVisitorGalleryPhotos(tenant?: HubTenant | null): string[] {
  if (!tenant) return [];
  const raw = Array.isArray(tenant.photos) ? tenant.photos : [];
  if (isCustomGalleryOnlyTenant(tenant) || Boolean(tenant.contact_info?.is_affiliate_only)) {
    return raw.filter(p => typeof p === "string" && p.trim() !== "" && !DEFAULT_30_SLOT_MOCKUPS.includes(p));
  }
  return raw.filter(p => typeof p === "string" && p.trim() !== "");
}

export function getProductPhotos(prod?: Partial<HubTenantProduct> | null): string[] {
  if (!prod) return [];
  const list: string[] = [];
  if (Array.isArray(prod.photos)) {
    for (const item of prod.photos) {
      if (typeof item === "string" && item.trim() !== "" && !list.includes(item.trim())) {
        list.push(item.trim());
      }
    }
  }
  if (typeof prod.photo_url === "string" && prod.photo_url.trim() !== "" && !list.includes(prod.photo_url.trim())) {
    list.unshift(prod.photo_url.trim());
  }
  return list;
}

export function formatWhatsAppDigits(raw?: string): string {
  const digits = String(raw || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("0") && digits.length === 11) {
    return "234" + digits.slice(1);
  }
  return digits;
}

export function getTenantInquiryWhatsApp(tenant?: HubTenant | null): string {
  if (isNoPriceTenant(tenant)) {
    return formatWhatsAppDigits(tenant?.contact_info?.hitech_whatsapp || "09166241953");
  }
  return formatWhatsAppDigits(tenant?.contact_info?.whatsapp);
}

export function getTenantTrialSummary(tenant?: HubTenant | null): string | null {
  if (!tenant) return null;
  const trialStatus = tenant.contact_info?.trial_status;
  const reviewDate = tenant.contact_info?.review_date;
  if (!trialStatus && !reviewDate) return null;
  if (trialStatus && reviewDate) return `${trialStatus} • Review: ${reviewDate}`;
  return trialStatus || (reviewDate ? `Review: ${reviewDate}` : null);
}

export const SHEMAU_TENANT_ID = "c1a9e7b0-4d3a-4b8e-9c2f-5e8a1b2c3d01";
export const BENEVIA_TENANT_ID = "b7e4c2a1-9f3d-4e8b-a5c6-1d2e3f4a5b01";

export const DEFAULT_INITIAL_TENANTS: HubTenant[] = [
  {
    id: "a0000000-0000-0000-0000-000000000001",
    tenant_name: "Martins",
    category: "Solar & Inverter Systems",
    description: "Certified solar installer and inverter technician. We provide custom home power audits, battery storage setup, and renewable energy maintenance across Lagos and Warri.",
    photos: ensure30PhotoSlots([
      "https://images.unsplash.com/photo-1509391366360-2e959784a276?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1508514177221-188b1cf16e9d?auto=format&fit=crop&w=800&q=80"
    ]),
    contact_info: {
      phone: "+2348033221144",
      whatsapp: "+2348033221144",
      email: "martins.solar@hitechhub.ng"
    },
    invoicing_enabled: true,
    referral_code: "MARTINSQW13",
    assigned_by: "master",
    commission_rate: 1.0,
    pixel_id: "",
    status: "active",
    date_added: new Date().toISOString(),
    referral_entries: 0,
    discovery_entries: 0
  },
  {
    id: "2bd9900a-c315-40ab-9e26-f59b62ba2a87",
    tenant_name: "Favour Atigolo (Shama's Findings)",
    category: "Home, Personal & Food Essentials",
    description: "Shama's Findings is an everyday-essentials brand built around three practical product lines: The Stain Rectifier (a 500ml multi-purpose cleaning and stain-removal product), female underwear and lingerie (sets, bralettes, camisoles, thongs, boxer pants, nightwear, loungewear), and crayfish products (flakes and headless crayfish for everyday cooking). Founded and run by Favour Toritsemofe Atigolo.",
    photos: ensure30PhotoSlots([
      "https://images.unsplash.com/photo-1583947215259-38e31be8751f?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=800&q=80"
    ]),
    contact_info: {
      email: "elishamaatigolo@gmail.com",
      phone: "+2347031489084",
      whatsapp: "+2347031489084"
    },
    invoicing_enabled: true,
    referral_code: "SHAMASFINDINGS01",
    assigned_by: "master",
    commission_rate: 1.0,
    pixel_id: "",
    status: "active",
    date_added: new Date().toISOString(),
    referral_entries: 0,
    discovery_entries: 0
  },
  {
    id: "a0000000-0000-0000-0000-000000000002",
    tenant_name: "Sumshi",
    category: "Solar Power & POS Systems",
    description: "Commercial and retail merchant solutions. Specialist in fast merchant Android POS terminals, agency banking setups, and high-efficiency backup solar systems for shops.",
    photos: ensure30PhotoSlots([
      "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1592833159155-c62df1b65634?auto=format&fit=crop&w=800&q=80"
    ]),
    contact_info: {
      phone: "+2348099887766",
      whatsapp: "+2348099887766",
      email: "sumshi.pos@hitechhub.ng"
    },
    invoicing_enabled: true,
    referral_code: "SUMSHI",
    assigned_by: "master",
    commission_rate: 1.0,
    pixel_id: "",
    status: "active",
    date_added: new Date().toISOString(),
    referral_entries: 0,
    discovery_entries: 0
  },
  {
    id: "920b105b-cf8f-4397-b5d8-8de25fd42e11",
    tenant_name: "Wealth",
    category: "Food — Fish Products",
    description: "Specialist supplier of quality dried crayfish, stockfish (cod/okporoko), and assorted premium fish products. Available in cups, kg, pieces, and wholesale bundles for homes, caterers, and food businesses.",
    photos: ensure30PhotoSlots([
      "https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1544551763-46a013bb70d5?auto=format&fit=crop&w=800&q=80"
    ]),
    contact_info: {
      phone: "+2348165103607",
      whatsapp: "+2348165103607",
      email: "wealth.fish@hitechhub.ng"
    },
    invoicing_enabled: true,
    referral_code: "WEALTHFISH01",
    assigned_by: "master",
    commission_rate: 1.0,
    pixel_id: "",
    status: "active",
    date_added: "2026-10-26T11:57:08.439522+00:00",
    referral_entries: 0,
    discovery_entries: 0
  },
  {
    id: SHEMAU_TENANT_ID,
    tenant_name: "Shema'u Tech Gadgets",
    category: "Printers, Laptops, Accessories, Solar & Power",
    description: "Printers, laptops, accessories, and solar & power equipment in Rimi LGA, Katsina State. Browse products and tap Ask for price to get current pricing and availability directly from HiTech.",
    photos: ensureEmpty30PhotoSlots([]),
    contact_info: {
      owner_name: "Shema'u Umar",
      phone: "+2349079804644",
      whatsapp: "+2349079804644",
      location: "Rimi LGA, Katsina State",
      facebook: "Shema'u Danjume",
      trial_days: 30,
      trial_status: "Trial (30 days)",
      review_date: "11 January 2027",
      no_price_mode: true,
      custom_gallery_only: true,
      hitech_whatsapp: "09166241953"
    },
    invoicing_enabled: false,
    referral_code: "SHEMAU01",
    assigned_by: "master",
    commission_rate: 1.0,
    pixel_id: "",
    status: "active",
    date_added: "2026-12-12T00:00:00.000Z",
    referral_entries: 0,
    discovery_entries: 0
  }
];

const HUBLET_TENANTS_COLUMNS =
  "id, tenant_name, category, description, photos, contact_info, invoicing_enabled, referral_code, assigned_by, commission_rate, pixel_id, status, date_added";

export type FetchTenantByCodeResult =
  | { status: "found"; tenant: HubTenant }
  | { status: "not_found" }
  | { status: "error"; message: string; code?: string; details?: string };

export async function fetchHubTenantByCode(code: string): Promise<FetchTenantByCodeResult> {
  const clean = (code || "").trim().toUpperCase();
  if (!clean) {
    return { status: "not_found" };
  }
  if (!isSupabaseConfigured) {
    console.error("[fetchHubTenantByCode] Supabase is not configured.", {
      message: "Supabase client is not configured",
      code: "NOT_CONFIGURED",
      details: "Missing Supabase URL or anon key",
    });
    return {
      status: "error",
      message: "Supabase client is not configured",
      code: "NOT_CONFIGURED",
      details: "Missing Supabase URL or anon key",
    };
  }

  const normalizeSingleTenant = (row: any): HubTenant => {
    const { pin: _pin, pin_hash: _pinHash, ...safeTenant } = row;
    const rawPhotos = Array.isArray(safeTenant.photos) ? safeTenant.photos : [];
    const realPhotos = rawPhotos.filter(
      (p: any) => typeof p === "string" && p.trim() !== "" && !DEFAULT_30_SLOT_MOCKUPS.includes(p)
    );
    return {
      ...safeTenant,
      category: typeof safeTenant.category === "string" ? safeTenant.category : "",
      description: typeof safeTenant.description === "string" ? safeTenant.description : "",
      contact_info: safeTenant.contact_info && typeof safeTenant.contact_info === "object" ? safeTenant.contact_info : {},
      photos: realPhotos,
    } as HubTenant;
  };

  try {
    const { data, error } = await supabase
      .from("hublet_tenants")
      .select(HUBLET_TENANTS_COLUMNS)
      .eq("referral_code", clean)
      .eq("status", "active")
      .maybeSingle();

    if (error) {
      console.error("[fetchHubTenantByCode] Supabase error:", {
        message: error.message,
        code: error.code,
        details: error.details,
      });
      return {
        status: "error",
        message: error.message || "Supabase query failed",
        code: error.code,
        details: error.details,
      };
    }

    if (data) {
      return { status: "found", tenant: normalizeSingleTenant(data) };
    }

    return { status: "not_found" };
  } catch (e: any) {
    console.error("[fetchHubTenantByCode] Network or unexpected error:", {
      message: e?.message,
      code: e?.code,
      details: e?.details,
    });
    return {
      status: "error",
      message: e?.message || "Network or unexpected error",
      code: e?.code,
      details: e?.details,
    };
  }
}

export async function fetchHubTenants(): Promise<HubTenant[]> {
  let list: HubTenant[] = [];
  try {
    const { data, error } = await supabase.from("hublet_tenants").select("*");
    if (!error && data && data.length > 0) {
      list = data as HubTenant[];
    }
  } catch (e) {}

  // Read server and local fallback caches
  let serverTenants: any[] = [];
  try {
    const res = await fetch("/api/tenants");
    if (res.ok) {
      serverTenants = await res.json();
    }
  } catch (e) {}

  const fallback = ((await readFallback("hublet_tenants_fallback")) as HubTenant[]) || [];

  if (list.length === 0) {
    if (serverTenants && serverTenants.length > 0) {
      list = serverTenants;
    } else if (fallback && fallback.length > 0) {
      list = fallback;
    } else {
      list = [...DEFAULT_INITIAL_TENANTS];
    }
  } else {
    // If Supabase returned rows, merge any custom non-mockup photos from server/fallback so they never revert
    list = list.map(supaTenant => {
      const matchServer = serverTenants.find((s: any) => s.id === supaTenant.id);
      const matchFallback = fallback.find(f => f.id === supaTenant.id);
      const cachedPhotos = matchServer?.photos || matchFallback?.photos;

      const isCustomOnly = isCustomGalleryOnlyTenant(supaTenant) || Boolean(supaTenant.contact_info?.is_affiliate_only);
      let mergedPhotos = ensureTenantGallerySlots(supaTenant, supaTenant.photos);
      if (Array.isArray(cachedPhotos) && cachedPhotos.length > 0) {
        mergedPhotos = mergedPhotos.map((photo, idx) => {
          const isMockupOrEmpty = isCustomOnly
            ? (!photo || photo.trim() === "" || DEFAULT_30_SLOT_MOCKUPS.includes(photo))
            : photo === DEFAULT_30_SLOT_MOCKUPS[idx];
          const cachedPhoto = cachedPhotos[idx];
          if (isMockupOrEmpty && cachedPhoto && cachedPhoto !== DEFAULT_30_SLOT_MOCKUPS[idx] && typeof cachedPhoto === "string" && cachedPhoto.trim() !== "") {
            return cachedPhoto;
          }
          return photo;
        });
      }

      return {
        ...supaTenant,
        photos: mergedPhotos
      };
    });
  }

  // Guarantee that all official initial tenants (Martins, Shama's Findings, Sumshi, Wealth, Shema'u Tech Gadgets) are always present
  for (const defTenant of DEFAULT_INITIAL_TENANTS) {
    const existingIndex = list.findIndex(
      t => t.id === defTenant.id || 
           t.referral_code?.toUpperCase() === defTenant.referral_code.toUpperCase() ||
           (t.tenant_name?.toLowerCase().includes("martins") && defTenant.tenant_name.toLowerCase().includes("martins")) ||
           (t.tenant_name?.toLowerCase().includes("shama") && defTenant.tenant_name.toLowerCase().includes("shama")) ||
           (t.tenant_name?.toLowerCase().includes("sumshi") && defTenant.tenant_name.toLowerCase().includes("sumshi")) ||
           (t.tenant_name?.toLowerCase().includes("wealth") && defTenant.tenant_name.toLowerCase().includes("wealth")) ||
           (t.tenant_name?.toLowerCase().includes("shema") && defTenant.tenant_name.toLowerCase().includes("shema")) ||
           (t.tenant_name?.toLowerCase().includes("benevia") && defTenant.tenant_name.toLowerCase().includes("benevia"))
    );

    if (existingIndex === -1) {
      list.push(defTenant);
    } else {
      // Keep existing custom edits (photos, etc.), but ensure referral_code and contact metadata are preserved
      const existing = list[existingIndex];
      const mergedContactInfo = {
        ...(defTenant.contact_info || {}),
        ...(existing.contact_info || {})
      };
      const mergedCandidate = {
        ...defTenant,
        ...existing,
        contact_info: mergedContactInfo,
        referral_code: existing.referral_code === "MARTINS" ? "MARTINSQW13" : (existing.referral_code || defTenant.referral_code),
        status: existing.status || "active",
      };
      list[existingIndex] = {
        ...mergedCandidate,
        photos: ensureTenantGallerySlots(mergedCandidate, existing.photos && existing.photos.length > 0 ? existing.photos : defTenant.photos)
      };
    }
  }

  // Ensure every tenant has its 30-slot structure and NEVER holds plain-text PINs
  const processed = list.map(t => {
    const { pin: _pin, pin_hash: _pinHash, ...safeTenant } = t as any;
    return {
      ...safeTenant,
      photos: ensureTenantGallerySlots(safeTenant, safeTenant.photos)
    } as HubTenant;
  });

  // Sync to fallback & localStorage in background
  writeFallback("hublet_tenants_fallback", processed);

  return processed;
}

export async function saveHubTenant(tenant: HubTenant) {
  const { pin: _pin, pin_hash: _pinHash, ...cleanTenant } = tenant as any;
  const sanitizedTenant = {
    ...cleanTenant,
    photos: ensureTenantGallerySlots(cleanTenant, cleanTenant.photos)
  };

  // 1. Immediately persist to localStorage/fallback cache so no UI edits are lost
  try {
    const current = (await readFallback("hublet_tenants_fallback")) as HubTenant[];
    const existingList = current && Array.isArray(current) && current.length > 0 ? current : [...DEFAULT_INITIAL_TENANTS];
    const updated = existingList.filter(t => t.id !== sanitizedTenant.id);
    updated.push(sanitizedTenant);
    await writeFallback("hublet_tenants_fallback", updated);
  } catch (e) {
    console.warn("Failed to write to fallback cache:", e);
  }

  // 2. Persist to server endpoints /api/tenants and /api/tenants/:id/photos
  try {
    await fetch(`/api/tenants/${sanitizedTenant.id}/photos`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ photos: sanitizedTenant.photos })
    });
  } catch (e) {}

  try {
    await fetch("/api/tenants", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(sanitizedTenant)
    });
  } catch (e) {}

  // 3. Persist to Supabase database (filtering strictly to valid columns of hublet_tenants schema)
  try {
    const dbPayload = {
      id: sanitizedTenant.id,
      tenant_name: sanitizedTenant.tenant_name,
      category: sanitizedTenant.category,
      description: sanitizedTenant.description,
      photos: sanitizedTenant.photos,
      contact_info: sanitizedTenant.contact_info,
      invoicing_enabled: sanitizedTenant.invoicing_enabled,
      referral_code: sanitizedTenant.referral_code,
      assigned_by: sanitizedTenant.assigned_by,
      commission_rate: sanitizedTenant.commission_rate,
      pixel_id: sanitizedTenant.pixel_id,
      status: sanitizedTenant.status,
      date_added: sanitizedTenant.date_added
    };

    const { error: upsertErr } = await supabase.from("hublet_tenants").upsert(dbPayload);
    if (upsertErr) {
      console.warn("Supabase upsert failed, attempting direct update of photos column:", upsertErr);
      const { error: updateErr } = await supabase
        .from("hublet_tenants")
        .update({ photos: sanitizedTenant.photos })
        .eq("id", sanitizedTenant.id);
      if (updateErr) {
        console.error("Direct update of photos failed:", updateErr);
      }
    }
  } catch (e) {
    console.warn("Supabase saveHubTenant error:", e);
  }
}

/**
 * Upload a tenant logo/photo directly to the Supabase `hitech-images` storage bucket.
 * Throws the real Supabase error instead of silently falling back to a data URL.
 */
export async function uploadTenantPhotoToBucket(file: File, tenantId: string): Promise<string> {
  if (!isSupabaseConfigured) {
    throw new Error("Supabase is not configured. Cannot upload to hitech-images storage bucket.");
  }
  if (!file || !file.type.startsWith("image/")) {
    throw new Error("Please select an image file (JPG, PNG, or WebP).");
  }

  const nameParts = (file.name || "").split(".");
  const rawExt = nameParts.length > 1 ? nameParts[nameParts.length - 1] : (file.type.split("/")[1] || "jpg");
  const safeExt = rawExt.toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  const safeTenantId = (tenantId || "tenant").replace(/[^a-zA-Z0-9_-]/g, "");
  const filePath = `tenants/${safeTenantId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${safeExt}`;

  const { error: uploadError } = await supabase.storage
    .from("hitech-images")
    .upload(filePath, file, {
      cacheControl: "3600",
      upsert: true,
      contentType: file.type || "image/jpeg",
    });

  if (uploadError) {
    console.error("[uploadTenantPhotoToBucket] Supabase storage error:", {
      message: uploadError.message,
      name: (uploadError as any).name,
      statusCode: (uploadError as any).statusCode,
    });
    throw new Error(uploadError.message || "Failed to upload photo to hitech-images bucket.");
  }

  const { data } = supabase.storage.from("hitech-images").getPublicUrl(filePath);
  if (!data?.publicUrl) {
    throw new Error("Photo uploaded, but could not get its public URL from hitech-images.");
  }
  return data.publicUrl;
}

/**
 * Update ONLY the `photos` column for a tenant in `hublet_tenants`.
 * Throws the real Supabase error if the update fails or affects no row.
 */
export async function updateHubTenantPhotos(tenant: HubTenant, photos: string[]): Promise<HubTenant> {
  if (!isSupabaseConfigured) {
    throw new Error("Supabase is not configured. Cannot save photo to hublet_tenants.");
  }

  const cleanPhotos = ensureTenantGallerySlots(tenant, photos);

  const { data, error } = await supabase
    .from("hublet_tenants")
    .update({ photos: cleanPhotos })
    .eq("id", tenant.id)
    .select("id, photos")
    .maybeSingle();

  if (error) {
    console.error("[updateHubTenantPhotos] Supabase update error:", {
      message: error.message,
      code: error.code,
      details: error.details,
      hint: error.hint,
    });
    throw new Error(error.message || "Failed to save photos in hublet_tenants.");
  }

  if (!data) {
    throw new Error(`No matching tenant row found in hublet_tenants for ${tenant.tenant_name} (${tenant.referral_code}).`);
  }

  const updatedTenant: HubTenant = {
    ...tenant,
    photos: ensureTenantGallerySlots(tenant, Array.isArray(data.photos) ? data.photos : cleanPhotos),
  };

  // Keep local fallback and dev server photo cache in sync so removed photos do not resurrect
  try {
    const current = (await readFallback("hublet_tenants_fallback")) as HubTenant[];
    if (Array.isArray(current)) {
      const updatedList = current.map(t => (t.id === updatedTenant.id ? { ...t, photos: updatedTenant.photos } : t));
      await writeFallback("hublet_tenants_fallback", updatedList);
    }
  } catch (e) {}

  try {
    await fetch(`/api/tenants/${updatedTenant.id}/photos`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ photos: updatedTenant.photos }),
    });
  } catch (e) {}

  return updatedTenant;
}

export async function deleteHubTenant(id: string) {
  const current = (await readFallback("hublet_tenants_fallback")) as HubTenant[];
  const existingList = current && Array.isArray(current) && current.length > 0 ? current : [...DEFAULT_INITIAL_TENANTS];
  await writeFallback("hublet_tenants_fallback", existingList.filter(t => t.id !== id));
  try { await supabase.from("hublet_tenants").delete().eq("id", id); } catch(e) {}
}

// Customer Storefront Discovery Matcher (matches public referral codes and brand names)
export function findMatchingTenant(tenants: HubTenant[], queryCode: string): HubTenant | undefined {
  if (!queryCode) return undefined;
  const clean = queryCode.trim().toUpperCase();
  const normalized = clean.replace(/[^A-Z0-9]/g, "");
  if (!normalized) return undefined;

  // 1. Exact match on referral_code
  let match = tenants.find(t => t.referral_code?.trim().toUpperCase() === clean);
  if (match) return match;

  // 2. Normalized alphanumeric match on referral_code
  match = tenants.find(t => (t.referral_code || "").replace(/[^A-Z0-9]/gi, "").toUpperCase() === normalized);
  if (match) return match;

  // 3. Martins alias matches (MARTINS, MARTINSQW13, MARTINS13, MARTIN)
  if (normalized === "MARTINS" || normalized === "MARTINSQW13" || normalized === "MARTINS13" || normalized === "MARTIN") {
    match = tenants.find(t => t.tenant_name.toLowerCase().includes("martins") || (t.referral_code || "").toUpperCase().includes("MARTINS"));
    if (match) return match;
  }

  // 4. Shama's Findings / Favour Atigolo alias matches (SHAMA, SHAMAS, SHAMASFINDINGS, SHAMASFINDINGS01, FAVOUR, FAVOR, ATIGOLO)
  if (
    normalized.startsWith("SHAMA") || 
    normalized.includes("FINDING") || 
    normalized === "FAVOUR" || 
    normalized === "FAVOR" ||
    normalized.includes("ATIGOLO")
  ) {
    match = tenants.find(t => 
      t.tenant_name.toLowerCase().includes("shama") || 
      t.tenant_name.toLowerCase().includes("favour") ||
      t.tenant_name.toLowerCase().includes("favor") ||
      (t.referral_code || "").toUpperCase().includes("SHAMA")
    );
    if (match) return match;
  }

  // 5. Sumshi alias matches (SUMSHI, SUMSHIPOS, SUMSHI-POS)
  if (normalized === "SUMSHI" || normalized.startsWith("SUMSHI")) {
    match = tenants.find(t => t.tenant_name.toLowerCase().includes("sumshi") || (t.referral_code || "").toUpperCase().includes("SUMSHI"));
    if (match) return match;
  }

  // 5b. Wealth alias matches (WEALTH, WEALTHFISH, WEALTHFISH01, CRAYFISH, STOCKFISH)
  if (
    normalized === "WEALTH" || 
    normalized.startsWith("WEALTH") || 
    normalized === "WEALTHFISH01" || 
    normalized === "WEALTHFISH" ||
    normalized.includes("FISH")
  ) {
    match = tenants.find(t => 
      t.tenant_name.toLowerCase().includes("wealth") || 
      (t.referral_code || "").toUpperCase().includes("WEALTH")
    );
    if (match) return match;
  }

  // 5c. Shema'u Tech Gadgets alias matches (SHEMAU, SHEMAU01, SHEMAUDANJUME)
  if (
    normalized === "SHEMAU" ||
    normalized === "SHEMAU01" ||
    normalized.startsWith("SHEMAU")
  ) {
    match = tenants.find(t =>
      t.tenant_name.toLowerCase().includes("shema") ||
      (t.referral_code || "").toUpperCase() === "SHEMAU01"
    );
    if (match) return match;
  }

  // 5d. Benevia World alias matches (BENEVIA, BENEVIA01, BENEVIAWORLD)
  if (
    normalized === "BENEVIA" ||
    normalized === "BENEVIA01" ||
    normalized.startsWith("BENEVIA")
  ) {
    match = tenants.find(t =>
      t.tenant_name.toLowerCase().includes("benevia") ||
      (t.referral_code || "").toUpperCase() === "BENEVIA01"
    );
    if (match) return match;
  }

  // 6. Substring match on tenant name or referral code
  match = tenants.find(t => 
    t.tenant_name.toUpperCase().includes(clean) || 
    clean.includes(t.tenant_name.toUpperCase()) ||
    (t.referral_code && clean.includes(t.referral_code.toUpperCase()))
  );
  if (match) return match;

  return undefined;
}

// -------------------------------------------------------------
// SERVER-SIDE AUTHENTICATION & SESSION HELPERS (SUPABASE RPC)
// -------------------------------------------------------------

export interface HiTechSession {
  id: string;
  code: string;
  name: string;
  role: string;
}

export const HITECH_SESSION_KEY = "hitech_session";

export function getHiTechSession(): HiTechSession | null {
  try {
    if (typeof window === "undefined") return null;
    const raw = window.sessionStorage.getItem(HITECH_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.id && parsed.code && parsed.name && parsed.role) {
      return {
        id: String(parsed.id),
        code: String(parsed.code),
        name: String(parsed.name),
        role: String(parsed.role),
      };
    }
  } catch (e) {}
  return null;
}

export function setHiTechSession(session: HiTechSession | null): void {
  try {
    if (typeof window === "undefined") return;
    if (!session) {
      window.sessionStorage.removeItem(HITECH_SESSION_KEY);
    } else {
      // Strictly persist only { id, code, name, role } — never any PIN
      window.sessionStorage.setItem(
        HITECH_SESSION_KEY,
        JSON.stringify({
          id: session.id,
          code: session.code,
          name: session.name,
          role: session.role,
        })
      );
    }
  } catch (e) {}
}

/**
 * Single helper exposing the logged-in person's id, code, and name
 * for screens such as the Customer Question Log.
 */
export function getLoggedInPerson(): { id: string; code: string; name: string; role: string } | null {
  return getHiTechSession();
}

export interface HiTechLoginResult {
  ok: boolean;
  id?: string;
  code?: string;
  name?: string;
  role?: string;
  message?: string;
  locked?: boolean;
  locked_until?: string | null;
}

export interface HiTechRpcResult {
  ok: boolean;
  message?: string;
}

export interface HiTechPersonRecord {
  id: string;
  code: string;
  name: string;
  role: string;
  active: boolean;
  last_login_at?: string | null;
}

export interface HiTechListPeopleResult {
  ok: boolean;
  message?: string;
  people?: HiTechPersonRecord[];
}

export interface HiTechTenantLoginResult {
  ok: boolean;
  tenant_id?: string;
  tenant_name?: string;
  message?: string;
  locked?: boolean;
  locked_until?: string | null;
}

export function formatConnectionErrorMessage(
  rawMessage?: string | null,
  fallback = "Request failed. Please try again."
): string {
  const msg = String(rawMessage || "").trim();
  if (!msg) return fallback;
  const lower = msg.toLowerCase();
  if (
    lower.includes("failed to fetch") ||
    lower.includes("fetch failed") ||
    lower.includes("networkerror") ||
    lower.includes("network request failed") ||
    lower.includes("load failed") ||
    lower.includes("err_name_not_resolved") ||
    lower.includes("err_internet_disconnected") ||
    lower.includes("err_connection") ||
    lower.includes("unable to reach") ||
    lower.includes("supabaseurl is required") ||
    lower.includes("invalid supabaseurl")
  ) {
    return "Cannot reach the server. Check your connection.";
  }
  return msg;
}

function normalizeRpcResponse<T>(data: any, error: any): T {
  if (error) {
    const rawMsg =
      (typeof error === "string" ? error : error?.message || error?.details || "") || "";
    return {
      ok: false,
      message: formatConnectionErrorMessage(rawMsg, "Request failed. Please try again."),
    } as unknown as T;
  }
  const parsed = Array.isArray(data) ? data[0] : data;
  if (!parsed || typeof parsed !== "object") {
    return {
      ok: false,
      message: "Unexpected response from server.",
    } as unknown as T;
  }
  return parsed as T;
}

export async function hitechLogin(p_code: string, p_pin: string): Promise<HiTechLoginResult> {
  if (!isSupabaseConfigured) {
    return { ok: false, message: "Cannot reach the server. Check your connection." };
  }
  try {
    const { data, error } = await supabase.rpc("hitech_login", {
      p_code: p_code.trim(),
      p_pin: p_pin.trim(),
    });
    return normalizeRpcResponse<HiTechLoginResult>(data, error);
  } catch (err: any) {
    return {
      ok: false,
      message: formatConnectionErrorMessage(err?.message, "Cannot reach the server. Check your connection."),
    };
  }
}

export async function hitechChangePin(
  p_code: string,
  p_old_pin: string,
  p_new_pin: string
): Promise<HiTechRpcResult> {
  try {
    const { data, error } = await supabase.rpc("hitech_change_pin", {
      p_code: p_code.trim(),
      p_old_pin: p_old_pin.trim(),
      p_new_pin: p_new_pin.trim(),
    });
    return normalizeRpcResponse<HiTechRpcResult>(data, error);
  } catch (err: any) {
    return {
      ok: false,
      message: formatConnectionErrorMessage(err?.message, "Cannot reach the server. Check your connection."),
    };
  }
}

export async function hitechAdminAddPerson(
  p_admin_code: string,
  p_admin_pin: string,
  p_name: string,
  p_code: string,
  p_role: string,
  p_pin: string
): Promise<HiTechRpcResult> {
  try {
    const { data, error } = await supabase.rpc("hitech_admin_add_person", {
      p_admin_code: p_admin_code.trim(),
      p_admin_pin: p_admin_pin.trim(),
      p_name: p_name.trim(),
      p_code: p_code.trim(),
      p_role: p_role.trim(),
      p_pin: p_pin.trim(),
    });
    return normalizeRpcResponse<HiTechRpcResult>(data, error);
  } catch (err: any) {
    return {
      ok: false,
      message: formatConnectionErrorMessage(err?.message, "Cannot reach the server. Check your connection."),
    };
  }
}

export async function hitechAdminResetPin(
  p_admin_code: string,
  p_admin_pin: string,
  p_target_code: string,
  p_new_pin: string
): Promise<HiTechRpcResult> {
  try {
    const { data, error } = await supabase.rpc("hitech_admin_reset_pin", {
      p_admin_code: p_admin_code.trim(),
      p_admin_pin: p_admin_pin.trim(),
      p_target_code: p_target_code.trim(),
      p_new_pin: p_new_pin.trim(),
    });
    return normalizeRpcResponse<HiTechRpcResult>(data, error);
  } catch (err: any) {
    return {
      ok: false,
      message: formatConnectionErrorMessage(err?.message, "Cannot reach the server. Check your connection."),
    };
  }
}

export async function hitechAdminListPeople(
  p_admin_code: string,
  p_admin_pin: string
): Promise<HiTechListPeopleResult> {
  try {
    const { data, error } = await supabase.rpc("hitech_admin_list_people", {
      p_admin_code: p_admin_code.trim(),
      p_admin_pin: p_admin_pin.trim(),
    });
    return normalizeRpcResponse<HiTechListPeopleResult>(data, error);
  } catch (err: any) {
    return {
      ok: false,
      message: formatConnectionErrorMessage(err?.message, "Cannot reach the server. Check your connection."),
    };
  }
}

export async function hitechAdminSetActive(
  p_admin_code: string,
  p_admin_pin: string,
  p_target_code: string,
  p_active: boolean
): Promise<HiTechRpcResult> {
  try {
    const { data, error } = await supabase.rpc("hitech_admin_set_active", {
      p_admin_code: p_admin_code.trim(),
      p_admin_pin: p_admin_pin.trim(),
      p_target_code: p_target_code.trim(),
      p_active,
    });
    return normalizeRpcResponse<HiTechRpcResult>(data, error);
  } catch (err: any) {
    return {
      ok: false,
      message: formatConnectionErrorMessage(err?.message, "Cannot reach the server. Check your connection."),
    };
  }
}

export async function hitechTenantLogin(
  p_referral_code: string,
  p_pin: string
): Promise<HiTechTenantLoginResult> {
  if (!isSupabaseConfigured) {
    return { ok: false, message: "Cannot reach the server. Check your connection." };
  }
  try {
    const { data, error } = await supabase.rpc("hitech_tenant_login", {
      p_referral_code: p_referral_code.trim(),
      p_pin: p_pin.trim(),
    });
    return normalizeRpcResponse<HiTechTenantLoginResult>(data, error);
  } catch (err: any) {
    return {
      ok: false,
      message: formatConnectionErrorMessage(err?.message, "Cannot reach the server. Check your connection."),
    };
  }
}

export async function hitechChangeTenantPin(
  p_referral_code: string,
  p_old_pin: string,
  p_new_pin: string
): Promise<HiTechRpcResult> {
  try {
    const { data, error } = await supabase.rpc("hitech_change_tenant_pin", {
      p_referral_code: p_referral_code.trim(),
      p_old_pin: p_old_pin.trim(),
      p_new_pin: p_new_pin.trim(),
    });
    return normalizeRpcResponse<HiTechRpcResult>(data, error);
  } catch (err: any) {
    return {
      ok: false,
      message: formatConnectionErrorMessage(err?.message, "Cannot reach the server. Check your connection."),
    };
  }
}

export async function hitechAdminSetTenantPin(
  p_admin_code: string,
  p_admin_pin: string,
  p_referral_code: string,
  p_new_pin: string
): Promise<HiTechRpcResult> {
  try {
    const { data, error } = await supabase.rpc("hitech_admin_set_tenant_pin", {
      p_admin_code: p_admin_code.trim(),
      p_admin_pin: p_admin_pin.trim(),
      p_referral_code: p_referral_code.trim(),
      p_new_pin: p_new_pin.trim(),
    });
    return normalizeRpcResponse<HiTechRpcResult>(data, error);
  } catch (err: any) {
    return {
      ok: false,
      message: formatConnectionErrorMessage(err?.message, "Cannot reach the server. Check your connection."),
    };
  }
}

export async function logAllyReferral(ally_id: string, referral_code: string) {
  try {
    await supabase.from("hublet_ally_referrals").insert({ ally_id, referral_code });
  } catch (e) {}
  
  const current = await readFallback("hublet_allies_fallback") as HubAlly[];
  const updated = current.map(a => {
    if (a.id === ally_id) {
      return { ...a, referral_count: (a.referral_count || 0) + 1 };
    }
    return a;
  });
  await writeFallback("hublet_allies_fallback", updated);
}

export async function logTenantTraffic(tenant_id: string, referral_code: string, source_type: 'referral' | 'discovery') {
  try {
    await supabase.from("hublet_tenant_traffic").insert({ tenant_id, source: source_type });
  } catch(e) {}
  
  const current = (await readFallback("hublet_tenants_fallback")) as HubTenant[];
  const existingList = current && current.length > 0 ? current : [...DEFAULT_INITIAL_TENANTS];
  const updated = existingList.map(t => {
    if (t.id === tenant_id || t.referral_code?.toUpperCase() === referral_code?.toUpperCase()) {
      if (source_type === 'referral') {
        return { ...t, referral_entries: (t.referral_entries || 0) + 1 };
      } else {
        return { ...t, discovery_entries: (t.discovery_entries || 0) + 1 };
      }
    }
    return t;
  });
  await writeFallback("hublet_tenants_fallback", updated);
}

export type TenantInterestAction =
  | "enter_showroom"
  | "view_product"
  | "whatsapp"
  | "add_to_order"
  | "cooperative";

export async function logTenantInterest(params: {
  referralCode?: string | null;
  productId?: string | number | null;
  productName?: string | null;
  action: TenantInterestAction;
}): Promise<void> {
  const code = (params.referralCode || "").trim();
  if (!code || !isSupabaseConfigured) return;
  try {
    await supabase.rpc("hitech_log_tenant_interest", {
      p_referral_code: code,
      p_product_id: params.productId != null && String(params.productId).trim() !== "" ? String(params.productId) : null,
      p_product_name: params.productName ? String(params.productName) : null,
      p_action: params.action,
    });
  } catch {
    // Quietly ignore tracking errors so the customer's action always succeeds.
  }
}

// -------------------------------------------------------------
// TENANT PRODUCTS API
// -------------------------------------------------------------
export const DEFAULT_TENANT_PRODUCTS: HubTenantProduct[] = [
  // Favour Atigolo / Shama's Findings
  {
    id: "prod-shama-1",
    tenant_id: "2bd9900a-c315-40ab-9e26-f59b62ba2a87",
    product_name: "The Stain Rectifier (500ml)",
    price: 4500,
    description: "Multi-purpose cleaning and rapid fabric/surface stain-removal solution. Gentle on textiles, tough on deep grease and stains.",
    photo_url: "https://images.unsplash.com/photo-1583947215259-38e31be8751f?auto=format&fit=crop&w=600&q=80",
    category: "Cleaning & Essentials",
    in_stock: true,
    date_added: new Date().toISOString()
  },
  {
    id: "prod-shama-2",
    tenant_id: "2bd9900a-c315-40ab-9e26-f59b62ba2a87",
    product_name: "Female Underwear & Intimates Collection",
    price: 6500,
    description: "Breathable cotton underwear, luxury sets, bralettes, camisoles, thongs, boxer pants, nightwear and comfy loungewear.",
    photo_url: "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=600&q=80",
    category: "Fashion & Intimates",
    in_stock: true,
    date_added: new Date().toISOString()
  },
  {
    id: "prod-shama-3",
    tenant_id: "2bd9900a-c315-40ab-9e26-f59b62ba2a87",
    product_name: "Premium Dried Crayfish Flakes & Headless",
    price: null, // Price on request
    description: "Specially selected, sun-dried, sand-free headless crayfish and aromatic flakes for rich Nigerian soups and everyday cooking.",
    photo_url: "https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?auto=format&fit=crop&w=600&q=80",
    category: "Food Essentials",
    in_stock: true,
    date_added: new Date().toISOString()
  },
  // Martins Solar
  {
    id: "prod-martins-1",
    tenant_id: "a0000000-0000-0000-0000-000000000001",
    product_name: "5kVA Pure Sine Wave Solar Hybrid Inverter",
    price: 680000,
    description: "High-power hybrid inverter with integrated MPPT solar charger for heavy home appliances and continuous power.",
    photo_url: "https://images.unsplash.com/photo-1509391366360-2e959784a276?auto=format&fit=crop&w=600&q=80",
    category: "Solar & Inverters",
    in_stock: true,
    date_added: new Date().toISOString()
  },
  {
    id: "prod-martins-2",
    tenant_id: "a0000000-0000-0000-0000-000000000001",
    product_name: "540W Monocrystalline Solar Panel",
    price: 125000,
    description: "Tier 1 high efficiency half-cut cell solar module with 25-year manufacturer performance warranty.",
    photo_url: "https://images.unsplash.com/photo-1508514177221-188b1cf16e9d?auto=format&fit=crop&w=600&q=80",
    category: "Solar & Inverters",
    in_stock: true,
    date_added: new Date().toISOString()
  },
  {
    id: "prod-martins-3",
    tenant_id: "a0000000-0000-0000-0000-000000000001",
    product_name: "Solar Maintenance & Battery Health Audit",
    price: null, // Price on request
    description: "On-site battery equalization, inverter calibration, solar panel cleaning, and full home electrical load analysis.",
    photo_url: "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=600&q=80",
    category: "Services & Audit",
    in_stock: true,
    date_added: new Date().toISOString()
  },
  // Sumshi
  {
    id: "prod-sumshi-1",
    tenant_id: "a0000000-0000-0000-0000-000000000002",
    product_name: "Smart 4G Android POS Terminal",
    price: 45000,
    description: "High-speed touchscreen POS terminal with built-in thermal receipt printer, instant settlement, and quad-SIM support.",
    photo_url: "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=600&q=80",
    category: "POS Terminals",
    in_stock: true,
    date_added: new Date().toISOString()
  },
  {
    id: "prod-sumshi-2",
    tenant_id: "a0000000-0000-0000-0000-000000000002",
    product_name: "Mini Solar Backup Station for POS & Routers",
    price: 85000,
    unit: "piece",
    description: "Uninterrupted DC mini-UPS with solar panel input, keeping POS terminals, WiFi routers, and phones powered 24/7.",
    photo_url: "https://images.unsplash.com/photo-1592833159155-c62df1b65634?auto=format&fit=crop&w=600&q=80",
    category: "Solar & Power",
    in_stock: true,
    date_added: new Date().toISOString()
  },
  // Wealth
  {
    id: "7aca5e4f-602e-4e57-affa-c8218a0c422f",
    tenant_id: "920b105b-cf8f-4397-b5d8-8de25fd42e11",
    product_name: "Crayfish",
    price: null, // Price on request
    unit: "cup",
    description: "Dried crayfish, sold by the cup. Pure, sand-free, and full of natural aroma for rich cooking.",
    photo_url: "https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?auto=format&fit=crop&w=600&q=80",
    category: "Crayfish",
    in_stock: true,
    date_added: "2026-10-26T11:57:08.439522+00:00"
  },
  {
    id: "d792dd94-4733-4654-89b0-8cb9d0f5b8bf",
    tenant_id: "920b105b-cf8f-4397-b5d8-8de25fd42e11",
    product_name: "Stockfish",
    price: null, // Price on request
    unit: "piece",
    description: "Dried premium stockfish (cod/okporoko). Thick-cut, deeply flavorful, and tender when cooked.",
    photo_url: "https://images.unsplash.com/photo-1544551763-46a013bb70d5?auto=format&fit=crop&w=600&q=80",
    category: "Stockfish",
    in_stock: true,
    date_added: "2026-10-26T11:57:08.439522+00:00"
  },
  // Shema'u Tech Gadgets (titles only, no prices, photos uploaded by admin/owner)
  {
    id: "c1a9e7b0-4d3a-4b8e-9c2f-5e8a1b2c3d11",
    tenant_id: SHEMAU_TENANT_ID,
    product_name: "HP Smart Tank Ink-Tank Printer",
    price: null,
    unit: "piece",
    description: "",
    photo_url: "",
    photos: [],
    category: "Printers",
    in_stock: true,
    date_added: "2026-12-12T00:00:00.000Z"
  },
  {
    id: "c1a9e7b0-4d3a-4b8e-9c2f-5e8a1b2c3d12",
    tenant_id: SHEMAU_TENANT_ID,
    product_name: "HP Monochrome Laser Printer",
    price: null,
    unit: "piece",
    description: "",
    photo_url: "",
    photos: [],
    category: "Printers",
    in_stock: true,
    date_added: "2026-12-12T00:00:00.000Z"
  },
  {
    id: "c1a9e7b0-4d3a-4b8e-9c2f-5e8a1b2c3d13",
    tenant_id: SHEMAU_TENANT_ID,
    product_name: "HP Smart Tank Printer (Red and White)",
    price: null,
    unit: "piece",
    description: "",
    photo_url: "",
    photos: [],
    category: "Printers",
    in_stock: true,
    date_added: "2026-12-12T00:00:00.000Z"
  },
  {
    id: "c1a9e7b0-4d3a-4b8e-9c2f-5e8a1b2c3d14",
    tenant_id: SHEMAU_TENANT_ID,
    product_name: "HP Neverstop Laser 1200A",
    price: null,
    unit: "piece",
    description: "",
    photo_url: "",
    photos: [],
    category: "Printers",
    in_stock: true,
    date_added: "2026-12-12T00:00:00.000Z"
  },
  {
    id: "c1a9e7b0-4d3a-4b8e-9c2f-5e8a1b2c3d15",
    tenant_id: SHEMAU_TENANT_ID,
    product_name: "HP Laser MFP 107w",
    price: null,
    unit: "piece",
    description: "",
    photo_url: "",
    photos: [],
    category: "Printers",
    in_stock: true,
    date_added: "2026-12-12T00:00:00.000Z"
  },
  {
    id: "c1a9e7b0-4d3a-4b8e-9c2f-5e8a1b2c3d16",
    tenant_id: SHEMAU_TENANT_ID,
    product_name: "HP Laptop (Silver-Grey)",
    price: null,
    unit: "piece",
    description: "",
    photo_url: "",
    photos: [],
    category: "Laptops",
    in_stock: true,
    date_added: "2026-12-12T00:00:00.000Z"
  },
  {
    id: "c1a9e7b0-4d3a-4b8e-9c2f-5e8a1b2c3d17",
    tenant_id: SHEMAU_TENANT_ID,
    product_name: "HP Laptop (Black)",
    price: null,
    unit: "piece",
    description: "",
    photo_url: "",
    photos: [],
    category: "Laptops",
    in_stock: true,
    date_added: "2026-12-12T00:00:00.000Z"
  },
  {
    id: "c1a9e7b0-4d3a-4b8e-9c2f-5e8a1b2c3d18",
    tenant_id: SHEMAU_TENANT_ID,
    product_name: "HP Laptop 14-inch (Silver)",
    price: null,
    unit: "piece",
    description: "",
    photo_url: "",
    photos: [],
    category: "Laptops",
    in_stock: true,
    date_added: "2026-12-12T00:00:00.000Z"
  },
  {
    id: "c1a9e7b0-4d3a-4b8e-9c2f-5e8a1b2c3d19",
    tenant_id: SHEMAU_TENANT_ID,
    product_name: "HP x360 Convertible with Pen (Rose Gold)",
    price: null,
    unit: "piece",
    description: "",
    photo_url: "",
    photos: [],
    category: "Laptops",
    in_stock: true,
    date_added: "2026-12-12T00:00:00.000Z"
  },
  {
    id: "c1a9e7b0-4d3a-4b8e-9c2f-5e8a1b2c3d1a",
    tenant_id: SHEMAU_TENANT_ID,
    product_name: "HP x360 Convertible (Silver)",
    price: null,
    unit: "piece",
    description: "",
    photo_url: "",
    photos: [],
    category: "Laptops",
    in_stock: true,
    date_added: "2026-12-12T00:00:00.000Z"
  },
  {
    id: "c1a9e7b0-4d3a-4b8e-9c2f-5e8a1b2c3d1b",
    tenant_id: SHEMAU_TENANT_ID,
    product_name: "HP Pavilion x360 (White)",
    price: null,
    unit: "piece",
    description: "",
    photo_url: "",
    photos: [],
    category: "Laptops",
    in_stock: true,
    date_added: "2026-12-12T00:00:00.000Z"
  },
  {
    id: "c1a9e7b0-4d3a-4b8e-9c2f-5e8a1b2c3d1c",
    tenant_id: SHEMAU_TENANT_ID,
    product_name: "HP Laptop (Purple)",
    price: null,
    unit: "piece",
    description: "",
    photo_url: "",
    photos: [],
    category: "Laptops",
    in_stock: true,
    date_added: "2026-12-12T00:00:00.000Z"
  },
  {
    id: "c1a9e7b0-4d3a-4b8e-9c2f-5e8a1b2c3d1d",
    tenant_id: SHEMAU_TENANT_ID,
    product_name: "HP Slim Laptop (Silver)",
    price: null,
    unit: "piece",
    description: "",
    photo_url: "",
    photos: [],
    category: "Laptops",
    in_stock: true,
    date_added: "2026-12-12T00:00:00.000Z"
  },
  {
    id: "c1a9e7b0-4d3a-4b8e-9c2f-5e8a1b2c3d1e",
    tenant_id: SHEMAU_TENANT_ID,
    product_name: "Power Banks, Speakers and Chargers",
    price: null,
    unit: "piece",
    description: "",
    photo_url: "",
    photos: [],
    category: "Accessories",
    in_stock: true,
    date_added: "2026-12-12T00:00:00.000Z"
  },
  {
    id: "c1a9e7b0-4d3a-4b8e-9c2f-5e8a1b2c3d1f",
    tenant_id: SHEMAU_TENANT_ID,
    product_name: "Power Banks, Wi-Fi Extenders, Routers and Hubs",
    price: null,
    unit: "piece",
    description: "",
    photo_url: "",
    photos: [],
    category: "Accessories",
    in_stock: true,
    date_added: "2026-12-12T00:00:00.000Z"
  },
  {
    id: "c1a9e7b0-4d3a-4b8e-9c2f-5e8a1b2c3d20",
    tenant_id: SHEMAU_TENANT_ID,
    product_name: "Blue Gate UPS",
    price: null,
    unit: "piece",
    description: "",
    photo_url: "",
    photos: [],
    category: "Solar & Power",
    in_stock: true,
    date_added: "2026-12-12T00:00:00.000Z"
  },
  {
    id: "c1a9e7b0-4d3a-4b8e-9c2f-5e8a1b2c3d21",
    tenant_id: SHEMAU_TENANT_ID,
    product_name: "Growatt 6kW Off-Grid Inverter",
    price: null,
    unit: "piece",
    description: "",
    photo_url: "",
    photos: [],
    category: "Solar & Power",
    in_stock: true,
    date_added: "2026-12-12T00:00:00.000Z"
  },
  {
    id: "c1a9e7b0-4d3a-4b8e-9c2f-5e8a1b2c3d22",
    tenant_id: SHEMAU_TENANT_ID,
    product_name: "Ultramax 12V 200Ah Lithium Battery",
    price: null,
    unit: "piece",
    description: "",
    photo_url: "",
    photos: [],
    category: "Solar & Power",
    in_stock: true,
    date_added: "2026-12-12T00:00:00.000Z"
  }
];

function matchesTenantId(productTenantId: string, queryTenantId: string): boolean {
  if (productTenantId === queryTenantId) return true;
  const tid = queryTenantId.toLowerCase();
  const ptid = (productTenantId || "").toLowerCase();
  if ((tid.includes("martins") || tid === "tenant-1" || tid === "a0000000-0000-0000-0000-000000000001") &&
      (ptid.includes("martins") || ptid === "tenant-1" || ptid === "a0000000-0000-0000-0000-000000000001")) {
    return true;
  }
  if ((tid.includes("sumshi") || tid === "tenant-2" || tid === "a0000000-0000-0000-0000-000000000002") &&
      (ptid.includes("sumshi") || ptid === "tenant-2" || ptid === "a0000000-0000-0000-0000-000000000002")) {
    return true;
  }
  if ((tid.includes("shama") || tid.includes("favour") || tid === "2bd9900a-c315-40ab-9e26-f59b62ba2a87") &&
      (ptid.includes("shama") || ptid.includes("favour") || ptid === "2bd9900a-c315-40ab-9e26-f59b62ba2a87")) {
    return true;
  }
  if ((tid.includes("wealth") || tid === "920b105b-cf8f-4397-b5d8-8de25fd42e11") &&
      (ptid.includes("wealth") || ptid === "920b105b-cf8f-4397-b5d8-8de25fd42e11")) {
    return true;
  }
  if ((tid.includes("shema") || tid === SHEMAU_TENANT_ID) &&
      (ptid.includes("shema") || ptid === SHEMAU_TENANT_ID)) {
    return true;
  }
  if ((tid.includes("benevia") || tid === BENEVIA_TENANT_ID) &&
      (ptid.includes("benevia") || ptid === BENEVIA_TENANT_ID)) {
    return true;
  }
  return false;
}

export async function fetchTenantProducts(tenantId?: string): Promise<HubTenantProduct[]> {
  let supaRows: HubTenantProduct[] = [];
  try {
    let query = supabase.from("hublet_tenant_products").select("*");
    if (tenantId) query = query.eq("tenant_id", tenantId);
    const { data, error } = await query;
    if (!error && Array.isArray(data) && data.length > 0) {
      supaRows = data as HubTenantProduct[];
    }
  } catch (e) {}

  let serverRows: HubTenantProduct[] = [];
  if (tenantId) {
    try {
      const res = await fetch(`/api/tenants/${tenantId}/products`);
      if (res.ok) {
        const parsed = await res.json();
        if (Array.isArray(parsed)) serverRows = parsed;
      }
    } catch (e) {}
  }

  const fallback = ((await readFallback("hublet_tenant_products_fallback")) as HubTenantProduct[]) || [];
  const deletedIds = new Set<string>(
    ((await readFallback("hublet_deleted_tenant_products_fallback")) as string[]) || []
  );

  const mergedMap = new Map<string, HubTenantProduct>();

  const upsertIntoMap = (item: HubTenantProduct) => {
    if (!item || !item.id || deletedIds.has(item.id)) return;
    const prev = mergedMap.get(item.id);
    if (!prev) {
      const photos = getProductPhotos(item);
      mergedMap.set(item.id, {
        ...item,
        photos,
        photo_url: photos[0] || item.photo_url || ""
      });
      return;
    }
    const prevPhotos = getProductPhotos(prev);
    const nextPhotos = getProductPhotos(item);
    const prevTime = prev.updated_at ? new Date(prev.updated_at).getTime() : 0;
    const nextTime = item.updated_at ? new Date(item.updated_at).getTime() : 0;
    const mergedPhotos = nextTime >= prevTime && nextPhotos.length > 0
      ? nextPhotos
      : (prevPhotos.length > nextPhotos.length ? prevPhotos : (nextPhotos.length > 0 ? nextPhotos : prevPhotos));
    const winner = nextTime >= prevTime ? item : prev;
    mergedMap.set(item.id, {
      ...prev,
      ...winner,
      photos: mergedPhotos,
      photo_url: mergedPhotos[0] || winner.photo_url || prev.photo_url || ""
    });
  };

  DEFAULT_TENANT_PRODUCTS.forEach(upsertIntoMap);
  fallback.forEach(upsertIntoMap);
  serverRows.forEach(upsertIntoMap);
  supaRows.forEach(upsertIntoMap);

  const allProds = Array.from(mergedMap.values());
  if (tenantId) {
    return allProds.filter(p => matchesTenantId(p.tenant_id, tenantId));
  }
  return allProds;
}

export async function saveTenantProduct(product: HubTenantProduct): Promise<void> {
  const normalizedPhotos = getProductPhotos(product);
  const nowIso = new Date().toISOString();
  const normalizedProduct: HubTenantProduct = {
    ...product,
    photos: normalizedPhotos,
    photo_url: normalizedPhotos[0] || product.photo_url || "",
    updated_at: nowIso
  };

  // Unmark deletion if re-saving same ID
  try {
    const deletedIds = ((await readFallback("hublet_deleted_tenant_products_fallback")) as string[]) || [];
    if (deletedIds.includes(normalizedProduct.id)) {
      await writeFallback("hublet_deleted_tenant_products_fallback", deletedIds.filter(id => id !== normalizedProduct.id));
    }
  } catch (e) {}

  // 1. Local fallback cache (immediate)
  const current = (await readFallback("hublet_tenant_products_fallback")) as HubTenantProduct[];
  const existingList = current.length > 0 ? current : [...DEFAULT_TENANT_PRODUCTS];
  const updated = existingList.filter(p => p.id !== normalizedProduct.id);
  updated.push(normalizedProduct);
  await writeFallback("hublet_tenant_products_fallback", updated);

  // 2. Server endpoint persistence (/api/tenants/:id/products)
  try {
    await fetch(`/api/tenants/${normalizedProduct.tenant_id}/products`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(normalizedProduct)
    });
  } catch (e) {}

  // 3. Supabase persistence (supports both with and without `photos` column)
  try {
    const { error } = await supabase.from("hublet_tenant_products").upsert(normalizedProduct);
    if (error) {
      // Retry without `photos` column in case ALTER TABLE hasn't been executed yet
      const { photos: _omitPhotos, ...legacyPayload } = normalizedProduct;
      await supabase.from("hublet_tenant_products").upsert(legacyPayload);
    }
  } catch (e) {}
}

// -------------------------------------------------------------
// TENANT ORDERS API
// -------------------------------------------------------------
export async function fetchTenantOrders(tenantId?: string): Promise<HubTenantOrder[]> {
  let serverOrders: HubTenantOrder[] = [];
  if (tenantId) {
    try {
      const res = await fetch(`/api/tenants/${tenantId}/orders`);
      if (res.ok) {
        serverOrders = await res.json();
      }
    } catch (e) {}
  }

  const fallback = ((await readFallback("hublet_tenant_orders_fallback")) as HubTenantOrder[]) || [];

  const combinedMap = new Map<string, HubTenantOrder>();
  fallback.forEach(o => combinedMap.set(o.id, o));
  serverOrders.forEach(o => combinedMap.set(o.id, o));
  const list = Array.from(combinedMap.values()).sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );

  if (tenantId) {
    return list.filter(o => o.tenant_id === tenantId);
  }
  return list;
}

export async function saveTenantOrder(order: Partial<HubTenantOrder> & {
  tenant_id: string;
  product_name: string;
  quantity: number;
}): Promise<HubTenantOrder> {
  const fullOrder: HubTenantOrder = {
    id: order.id || `ord-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    tenant_id: order.tenant_id,
    tenant_name: order.tenant_name,
    product_id: order.product_id,
    product_name: order.product_name,
    quantity: order.quantity,
    unit: order.unit || "piece",
    unit_price: order.unit_price ?? null,
    total_amount: order.total_amount ?? (order.unit_price ? order.quantity * order.unit_price : 0),
    customer_name: order.customer_name || "Customer",
    customer_phone: order.customer_phone || "",
    delivery: !!order.delivery,
    delivery_address: order.delivery_address,
    notes: order.notes,
    status: (order.status as any) || "New",
    created_at: order.created_at || new Date().toISOString()
  };

  // 1. Persist to server
  try {
    await fetch(`/api/tenants/${fullOrder.tenant_id}/orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(fullOrder)
    });
  } catch (e) {}

  // 2. Persist to fallback / client_channels
  const current = ((await readFallback("hublet_tenant_orders_fallback")) as HubTenantOrder[]) || [];
  const updated = [fullOrder, ...current.filter(o => o.id !== fullOrder.id)];
  await writeFallback("hublet_tenant_orders_fallback", updated);
  return fullOrder;
}

export async function updateTenantOrderStatus(
  orderId: string,
  status: "New" | "Processing" | "Completed"
): Promise<void> {
  const current = ((await readFallback("hublet_tenant_orders_fallback")) as HubTenantOrder[]) || [];
  const target = current.find(o => o.id === orderId);
  if (target) {
    target.status = status;
    await saveTenantOrder(target);
  }
}

export async function deleteTenantProduct(productId: string, tenantId?: string): Promise<void> {
  try {
    await supabase.from("hublet_tenant_products").delete().eq("id", productId);
  } catch (e) {}

  if (tenantId) {
    try {
      await fetch(`/api/tenants/${tenantId}/products/${productId}`, { method: "DELETE" });
    } catch (e) {}
  }

  try {
    const deletedIds = ((await readFallback("hublet_deleted_tenant_products_fallback")) as string[]) || [];
    if (!deletedIds.includes(productId)) {
      await writeFallback("hublet_deleted_tenant_products_fallback", [...deletedIds, productId]);
    }
  } catch (e) {}

  const current = (await readFallback("hublet_tenant_products_fallback")) as HubTenantProduct[];
  const existingList = current.length > 0 ? current : [...DEFAULT_TENANT_PRODUCTS];
  const updated = existingList.filter(p => p.id !== productId);
  await writeFallback("hublet_tenant_products_fallback", updated);
}

// -------------------------------------------------------------
// TENANT COMMISSIONS API
// -------------------------------------------------------------
export async function fetchTenantCommissions(tenantId?: string): Promise<HubTenantCommission[]> {
  try {
    let query = supabase.from("hublet_tenant_commissions").select("*").order("created_at", { ascending: false });
    if (tenantId) query = query.eq("tenant_id", tenantId);
    const { data, error } = await query;
    if (!error && data) return data as HubTenantCommission[];
  } catch (e) {}

  const fallback = (await readFallback("hublet_tenant_commissions_fallback")) as HubTenantCommission[];
  if (tenantId) {
    return fallback.filter(c => c.tenant_id === tenantId);
  }
  return fallback;
}

export async function logTenantCommission(commission: Omit<HubTenantCommission, "id" | "created_at">): Promise<void> {
  const newRow = {
    ...commission,
    id: "comm-" + Date.now() + Math.random().toString(36).substring(5),
    created_at: new Date().toISOString()
  };
  try {
    const { error } = await supabase.from("hublet_tenant_commissions").insert(newRow);
    if (!error) return;
  } catch (e) {}

  const current = (await readFallback("hublet_tenant_commissions_fallback")) as HubTenantCommission[];
  current.unshift(newRow);
  await writeFallback("hublet_tenant_commissions_fallback", current);
}

export async function updateCommissionStatus(
  commissionId: string, 
  status: "Pending" | "Paid" | "Reversed",
  reversalReason?: string,
  reversedBy?: string
): Promise<void> {
  const updates: any = { status };
  if (status === "Reversed") {
    updates.reversed_at = new Date().toISOString();
    updates.reversed_by = reversedBy || "Master/Manager";
    updates.reversal_reason = reversalReason || "Order cancelled or reversed";
  }

  try {
    const { error } = await supabase.from("hublet_tenant_commissions").update(updates).eq("id", commissionId);
    if (!error) return;
  } catch (e) {}

  const current = (await readFallback("hublet_tenant_commissions_fallback")) as HubTenantCommission[];
  const updated = current.map(c => c.id === commissionId ? { ...c, ...updates } : c);
  await writeFallback("hublet_tenant_commissions_fallback", updated);
}

// -------------------------------------------------------------
// MASTER TENANT NOTIFICATIONS API
// -------------------------------------------------------------
export async function fetchMasterTenantNotifications(): Promise<MasterTenantNotification[]> {
  try {
    const { data, error } = await supabase
      .from("hitech_master_tenant_notifications")
      .select("*")
      .order("created_at", { ascending: false });
    if (!error && data) return data as MasterTenantNotification[];
  } catch (e) {}

  return (await readFallback("master_tenant_notifications_fallback")) as MasterTenantNotification[];
}

export async function createMasterTenantNotification(notif: Omit<MasterTenantNotification, "id" | "created_at">): Promise<void> {
  const newRow = {
    ...notif,
    id: "notif-" + Date.now(),
    created_at: new Date().toISOString()
  };
  try {
    const { error } = await supabase.from("hitech_master_tenant_notifications").insert(newRow);
    if (!error) return;
  } catch (e) {}

  const current = (await readFallback("master_tenant_notifications_fallback")) as MasterTenantNotification[];
  current.unshift(newRow);
  await writeFallback("master_tenant_notifications_fallback", current);
}

export async function acknowledgeMasterTenantNotification(id: string): Promise<void> {
  try {
    const { error } = await supabase
      .from("hitech_master_tenant_notifications")
      .update({ acknowledged: true })
      .eq("id", id);
    if (!error) return;
  } catch (e) {}

  const current = (await readFallback("master_tenant_notifications_fallback")) as MasterTenantNotification[];
  const updated = current.map(n => n.id === id ? { ...n, acknowledged: true } : n);
  await writeFallback("master_tenant_notifications_fallback", updated);
}
// ==========================================

// -------------------------------------------------------------
// MASTER SECTION API
// -------------------------------------------------------------

export interface MasterTimelineEntry {
  id?: string;
  client_id?: string;
  month: string;
  phase_label: string;
  what_was_done: string;
  what_was_achieved: string;
  created_at?: string;
  updated_at?: string;
}

export interface MasterEngine {
  id?: string;
  client_id?: string;
  engine_name: string;
  status: "Not Started" | "Building" | "Active" | "Weak/Unclear";
  notes: string;
  updated_at?: string;
}

export interface MasterTarget {
  id?: string;
  client_id?: string;
  engine_name: string;
  target_description: string;
  progress_notes: string;
  status: "Not Met" | "In Progress" | "Met";
  updated_at?: string;
}

export interface MasterStaff {
  id?: string;
  client_id?: string;
  staff_name: string;
  role: string;
  interest_level: "Engaged" | "Minimal" | "Not Participating";
  notes: string;
  updated_at?: string;
}

export interface MasterStaffLog {
  id?: string;
  staff_id: string;
  activity_type: string;
  description: string;
  logged_at?: string;
}

export async function fetchMasterTimeline() {
  const { data, error } = await supabase
    .from("hitech_master_timeline")
    .select("*")
    .eq("client_id", CLIENT_ID)
    .order("created_at", { ascending: false });
  if (error) console.error("Error fetching master timeline:", error);
  return data || [];
}

export async function upsertMasterTimeline(entry: MasterTimelineEntry) {
  const { data, error } = await supabase
    .from("hitech_master_timeline")
    .upsert({ ...entry, client_id: CLIENT_ID, updated_at: new Date().toISOString() })
    .select();
  if (error) console.error("Error saving master timeline:", error);
  return data;
}

export async function fetchMasterEngines() {
  const { data, error } = await supabase
    .from("hitech_master_engines")
    .select("*")
    .eq("client_id", CLIENT_ID)
    .order("engine_name", { ascending: true });
  if (error) console.error("Error fetching master engines:", error);
  return data || [];
}

export async function upsertMasterEngine(engine: MasterEngine) {
  const { data, error } = await supabase
    .from("hitech_master_engines")
    .upsert({ ...engine, client_id: CLIENT_ID, updated_at: new Date().toISOString() })
    .select();
  if (error) console.error("Error saving master engine:", error);
  return data;
}

export async function fetchMasterTargets() {
  const { data, error } = await supabase
    .from("hitech_master_targets")
    .select("*")
    .eq("client_id", CLIENT_ID);
  if (error) console.error("Error fetching master targets:", error);
  return data || [];
}

export async function upsertMasterTarget(target: MasterTarget) {
  const { data, error } = await supabase
    .from("hitech_master_targets")
    .upsert({ ...target, client_id: CLIENT_ID, updated_at: new Date().toISOString() })
    .select();
  if (error) console.error("Error saving master target:", error);
  return data;
}

export async function fetchMasterStaff() {
  const { data, error } = await supabase
    .from("hitech_staff_evaluation")
    .select("*")
    .eq("client_id", CLIENT_ID);
  if (error) console.error("Error fetching master staff:", error);
  return data || [];
}

export async function upsertMasterStaff(staff: MasterStaff) {
  const { data, error } = await supabase
    .from("hitech_staff_evaluation")
    .upsert({ ...staff, client_id: CLIENT_ID, updated_at: new Date().toISOString() })
    .select();
  if (error) console.error("Error saving master staff:", error);
  return data;
}

export async function deleteMasterTimelineEntry(id: string) {
  await supabase.from("hitech_master_timeline").delete().eq("id", id);
}

export async function deleteMasterTarget(id: string) {
  await supabase.from("hitech_master_targets").delete().eq("id", id);
}

export async function deleteMasterStaff(id: string) {
  await supabase.from("hitech_staff_evaluation").delete().eq("id", id);
}


// -------------------------------------------------------------
// MANAGE STAFF API
// -------------------------------------------------------------

export interface StaffWeeklyLog {
  id?: string;
  staff_id: string;
  date_submitted: string;
  base_catalog_updates: string | number;
  base_ad_posts: string | number;
  edu_link: string;
  edu_views: string;
  ent_link: string;
  ent_views: string;
  conv_note: string;
  approval_status: "Pending" | "Approved";
  approved_by?: string;
  approved_at?: string;
  created_at?: string;
}

export async function fetchWeeklyLogs() {
  const { data, error } = await supabase
    .from("hitech_weekly_logs")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) console.error("Error fetching weekly logs:", error);
  return data || [];
}

export async function approveWeeklyLog(id: string, managerName: string) {
  const { data, error } = await supabase
    .from("hitech_weekly_logs")
    .update({ 
      approval_status: "Approved", 
      approved_by: managerName, 
      approved_at: new Date().toISOString() 
    })
    .eq("id", id)
    .select();
  if (error) console.error("Error approving weekly log:", error);
  return data;
}

// -------------------------------------------------------------
// CUSTOMER QUESTION LOG API (Supabase hitech_question_log only)
// -------------------------------------------------------------

export const QUESTION_LOG_SOURCES = [
  "Store",
  "Facebook",
  "WhatsApp",
  "Walk-in",
  "Phone",
  "Ticket",
  "Other",
] as const;

export const QUESTION_LOG_INTENTS = [
  "Billing",
  "Technical",
  "Account",
  "Product Enquiry",
  "Other",
] as const;

export const QUESTION_LOG_SENTIMENTS = [
  "Positive",
  "Neutral",
  "Negative",
] as const;

export const QUESTION_LOG_PII_KINDS = [
  "Name",
  "Phone number",
  "Email",
  "Address",
  "Other",
] as const;

export const QUESTION_LOG_CONFIDENCES = ["Clear", "Tricky"] as const;

export const QUESTION_LOG_TRICKY_REASONS = [
  "Could be two intents",
  "Wording unclear",
  "Mixed feeling",
  "Other",
] as const;

export const QUESTION_LOG_STORE_HAD_ANSWER = [
  "Yes",
  "No",
  "Not sure",
] as const;

export const QUESTION_LOG_MISSING_ITEMS = [
  "Price",
  "Stock",
  "Delivery info",
  "Specs",
  "Photo",
  "Other",
] as const;

export type QuestionLogSource = (typeof QUESTION_LOG_SOURCES)[number];
export type QuestionLogIntent = (typeof QUESTION_LOG_INTENTS)[number];
export type QuestionLogSentiment = (typeof QUESTION_LOG_SENTIMENTS)[number];
export type QuestionLogPiiKind = (typeof QUESTION_LOG_PII_KINDS)[number];
export type QuestionLogConfidence = (typeof QUESTION_LOG_CONFIDENCES)[number];
export type QuestionLogTrickyReason = (typeof QUESTION_LOG_TRICKY_REASONS)[number];
export type QuestionLogStoreHadAnswer = (typeof QUESTION_LOG_STORE_HAD_ANSWER)[number];
export type QuestionLogMissingItem = (typeof QUESTION_LOG_MISSING_ITEMS)[number];

export interface HiTechQuestionLogEntry {
  id: string;
  entry_no?: number;
  client_id: string;
  logged_by_staff_id: string;
  logged_by_name: string;
  asked_on: string;
  logged_at: string;
  updated_at?: string;
  source: QuestionLogSource;
  recalled: boolean;
  question_text: string;
  status: "unlabeled" | "labeled";
  intent?: QuestionLogIntent | null;
  sentiment?: QuestionLogSentiment | null;
  pii_present?: boolean | null;
  pii_kind?: QuestionLogPiiKind | null;
  confidence?: QuestionLogConfidence | null;
  tricky_reasons?: string[] | null;
  tricky_note?: string | null;
  store_had_answer?: QuestionLogStoreHadAnswer | null;
  missing_items?: string[] | null;
  review_status?: string | null;
  reviewed_by?: string | null;
  reviewed_at?: string | null;
  review_note?: string | null;
}

export const QUESTION_LOG_PII_WARNING =
  "Please replace personal details with [PHONE] or [EMAIL] and set Personal details to Yes.";

export function containsRawPii(text: string): boolean {
  if (!text) return false;
  const collapsedDigits = text.replace(/[\s-]+/g, "");
  if (/\d{10,}/.test(collapsedDigits)) return true;
  if (/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(text)) return true;
  return false;
}

export function isQuestionLogNeedsFix(reviewStatus?: string | null): boolean {
  if (!reviewStatus) return false;
  const norm = reviewStatus.trim().toLowerCase();
  return norm === "needs_fix" || norm === "needs fix";
}

export function isQuestionLogReviewed(reviewStatus?: string | null): boolean {
  return (reviewStatus || "").trim().toLowerCase() === "reviewed";
}

export function getLocalTodayIsoDate(): string {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export function formatDbErrorMessage(err: any, fallback: string): string {
  if (!err) return fallback;
  const msg = typeof err === "string" ? err : err.message || err.details || err.hint;
  return msg ? String(msg) : fallback;
}

export async function fetchStaffQuestionLogs(staffCode: string): Promise<HiTechQuestionLogEntry[]> {
  const { data, error } = await supabase
    .from("hitech_question_log")
    .select("*")
    .eq("client_id", CLIENT_ID)
    .eq("logged_by_staff_id", staffCode)
    .order("logged_at", { ascending: false });

  if (error) {
    throw new Error(formatDbErrorMessage(error, "Could not load your question log entries."));
  }
  return (data || []) as HiTechQuestionLogEntry[];
}

export async function fetchAllQuestionLogs(): Promise<HiTechQuestionLogEntry[]> {
  const { data, error } = await supabase
    .from("hitech_question_log")
    .select("*")
    .eq("client_id", CLIENT_ID)
    .order("logged_at", { ascending: false });

  if (error) {
    throw new Error(formatDbErrorMessage(error, "Could not load customer question log entries."));
  }
  return (data || []) as HiTechQuestionLogEntry[];
}

export async function createQuestionLogEntry(payload: {
  logged_by_staff_id: string;
  logged_by_name: string;
  asked_on: string;
  source: QuestionLogSource;
  recalled: boolean;
  question_text: string;
}): Promise<HiTechQuestionLogEntry> {
  const { data, error } = await supabase
    .from("hitech_question_log")
    .insert([
      {
        client_id: CLIENT_ID,
        logged_by_staff_id: payload.logged_by_staff_id,
        logged_by_name: payload.logged_by_name,
        asked_on: payload.asked_on,
        source: payload.source,
        recalled: payload.recalled,
        question_text: payload.question_text.trim(),
        status: "unlabeled",
      },
    ])
    .select()
    .single();

  if (error) {
    throw new Error(formatDbErrorMessage(error, "Could not save question entry."));
  }
  return data as HiTechQuestionLogEntry;
}

export async function updateQuestionLogLabels(
  id: string,
  payload: {
    intent: QuestionLogIntent;
    sentiment: QuestionLogSentiment;
    pii_present: boolean;
    pii_kind: QuestionLogPiiKind | null;
    confidence: QuestionLogConfidence;
    tricky_reasons: string[];
    tricky_note: string | null;
    store_had_answer: QuestionLogStoreHadAnswer;
    missing_items: string[];
    resetReviewToPending?: boolean;
  }
): Promise<HiTechQuestionLogEntry> {
  const updateBody: Record<string, any> = {
    status: "labeled",
    intent: payload.intent,
    sentiment: payload.sentiment,
    pii_present: payload.pii_present,
    pii_kind: payload.pii_present ? payload.pii_kind : null,
    confidence: payload.confidence,
    tricky_reasons: payload.confidence === "Tricky" ? payload.tricky_reasons : [],
    tricky_note: payload.confidence === "Tricky" ? (payload.tricky_note?.trim() || null) : null,
    store_had_answer: payload.store_had_answer,
    missing_items: payload.store_had_answer === "No" ? payload.missing_items : [],
    updated_at: new Date().toISOString(),
  };

  if (payload.resetReviewToPending) {
    updateBody.review_status = "pending";
  }

  const { data, error } = await supabase
    .from("hitech_question_log")
    .update(updateBody)
    .eq("id", id)
    .select()
    .single();

  if (error) {
    throw new Error(formatDbErrorMessage(error, "Could not save labels."));
  }
  return data as HiTechQuestionLogEntry;
}

export async function reviewQuestionLogEntry(
  id: string,
  payload: {
    decision: "reviewed" | "needs_fix";
    reviewed_by: string;
    review_note?: string | null;
  }
): Promise<HiTechQuestionLogEntry> {
  const nowIso = new Date().toISOString();
  const baseBody: Record<string, any> = {
    review_status: payload.decision,
    reviewed_by: payload.reviewed_by,
    reviewed_at: nowIso,
    updated_at: nowIso,
  };
  if (payload.decision === "needs_fix") {
    baseBody.review_note = payload.review_note?.trim() || "";
  }

  const { data, error } = await supabase
    .from("hitech_question_log")
    .update(baseBody)
    .eq("id", id)
    .select()
    .single();

  if (
    error &&
    payload.decision === "needs_fix" &&
    (error.code === "23514" || (error.message || "").toLowerCase().includes("review_status"))
  ) {
    // Support check constraints that use spaced 'needs fix' instead of 'needs_fix'
    const retry = await supabase
      .from("hitech_question_log")
      .update({ ...baseBody, review_status: "needs fix" })
      .eq("id", id)
      .select()
      .single();
    if (retry.error) {
      throw new Error(formatDbErrorMessage(retry.error, "Could not save review status."));
    }
    return retry.data as HiTechQuestionLogEntry;
  }

  if (error) {
    throw new Error(formatDbErrorMessage(error, "Could not save review status."));
  }
  return data as HiTechQuestionLogEntry;
}

// -------------------------------------------------------------
// PAY WITH MY COOPERATIVE RPC HELPERS (no localStorage, no browser PIN checks)
// -------------------------------------------------------------

export type CoopRequestStatus =
  | "requested"
  | "quoted"
  | "approved"
  | "paid_claimed"
  | "payment_confirmed"
  | "released"
  | "declined_shop"
  | "declined_coop"
  | "expired"
  | "cancelled";

export function parseNairaNumeric(value: number | string | null | undefined): number {
  if (value === null || value === undefined) return 0;
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  const trimmed = String(value).trim();
  if (!trimmed || trimmed.toUpperCase() === "CALL") return 0;
  const cleaned = trimmed
    .replace(/^(?:₦|NGN|N|\s)+/i, "")
    .replace(/[₦,\s]/g, "")
    .replace(/[^\d.-]/g, "");
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function formatNaira(value: number | string | null | undefined): string {
  if (value === null || value === undefined || value === "") return "—";
  const str = String(value).trim();
  if (str.toUpperCase() === "CALL") return "CALL";
  if (!/\d/.test(str)) return str;
  const num = parseNairaNumeric(str);
  return `₦${num.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
}

export interface CoopPublicItem {
  code: string;
  name: string;
}

export interface CoopPublicListResult extends HiTechRpcResult {
  cooperatives?: CoopPublicItem[];
}

export interface CoopCreateRequestResult extends HiTechRpcResult {
  request_no?: string;
}

export interface CoopRequestStatusResult extends HiTechRpcResult {
  request_no?: string;
  status?: CoopRequestStatus | string;
  cooperative?: string;
  product_name?: string;
  quantity?: number;
  amount?: number | string | null;
  amount_confirmed?: boolean;
  quote_valid_until?: string | null;
  pay_by?: string | null;
  approval_code?: string | null;
  decline_reason?: string | null;
}

export interface CoopDeskSession {
  id: string;
  code: string;
  name: string;
}

export interface CoopLoginResult extends HiTechRpcResult {
  id?: string;
  code?: string;
  name?: string;
  locked?: boolean;
  locked_until?: string | null;
}

export interface CoopDeskRequestRecord {
  request_no: string;
  member_code?: string;
  member_name?: string;
  member_phone?: string;
  product_name?: string;
  quantity?: number;
  status: CoopRequestStatus | string;
  amount?: number | string | null;
  amount_confirmed?: boolean;
  quote_valid_until?: string | null;
  pay_by?: string | null;
  approval_code?: string | null;
  decline_reason?: string | null;
  created_at?: string;
}

export interface CoopListRequestsResult extends HiTechRpcResult {
  requests?: CoopDeskRequestRecord[];
}

export interface CoopDecideResult extends HiTechRpcResult {
  status?: string;
  approval_code?: string | null;
  pay_by?: string | null;
}

export interface ShopCoopRequestRecord {
  request_no: string;
  cooperative?: string;
  member_code?: string;
  member_name?: string;
  member_phone?: string;
  product_ref?: string;
  product_name?: string;
  quantity?: number;
  status: CoopRequestStatus | string;
  quoted_unit_price?: number | string | null;
  confirmed_unit_price?: number | string | null;
  coop_unit_price?: number | string | null;
  amount_due?: number | string | null;
  platform_fee?: number | string | null;
  quote_valid_until?: string | null;
  pay_by?: string | null;
  payment_ref?: string | null;
  paid_claimed_at?: string | null;
  bank_ref?: string | null;
  decline_reason?: string | null;
  released_to?: string | null;
  released_at?: string | null;
  created_at?: string;
}

export interface ShopListCoopRequestsResult extends HiTechRpcResult {
  requests?: ShopCoopRequestRecord[];
}

export interface ShopReviewResult extends HiTechRpcResult {
  amount_due?: number | string | null;
  status?: string;
}

export interface AdminCoopRecord {
  code: string;
  name: string;
  reg_number?: string;
  contact_name?: string;
  contact_phone?: string;
  status: "pending" | "verified" | "suspended" | string;
  coop_discount_pct?: number;
  service_charge_pct?: number;
  platform_fee_pct?: number;
  requests?: number;
  released?: number;
}

export interface AdminListCoopsResult extends HiTechRpcResult {
  cooperatives?: AdminCoopRecord[];
}

export async function hitechCoopPublicList(): Promise<CoopPublicListResult> {
  try {
    const { data, error } = await supabase.rpc("hitech_coop_public_list");
    return normalizeRpcResponse<CoopPublicListResult>(data, error);
  } catch (err: any) {
    return { ok: false, message: err?.message || "Unable to load cooperatives." };
  }
}

export async function hitechCoopCreateRequest(params: {
  p_coop_code: string;
  p_member_code: string;
  p_member_name: string;
  p_member_phone: string;
  p_product_ref: string;
  p_product_name: string;
  p_quoted_price: number;
  p_quantity: number;
}): Promise<CoopCreateRequestResult> {
  try {
    const { data, error } = await supabase.rpc("hitech_coop_create_request", {
      p_coop_code: params.p_coop_code.trim(),
      p_member_code: params.p_member_code.trim(),
      p_member_name: params.p_member_name.trim(),
      p_member_phone: params.p_member_phone.trim(),
      p_product_ref: params.p_product_ref.trim(),
      p_product_name: params.p_product_name.trim(),
      p_quoted_price: params.p_quoted_price,
      p_quantity: params.p_quantity,
    });
    return normalizeRpcResponse<CoopCreateRequestResult>(data, error);
  } catch (err: any) {
    return { ok: false, message: err?.message || "Unable to create cooperative request." };
  }
}

export async function hitechCoopRequestStatus(
  p_request_no: string,
  p_phone: string
): Promise<CoopRequestStatusResult> {
  try {
    const { data, error } = await supabase.rpc("hitech_coop_request_status", {
      p_request_no: p_request_no.trim(),
      p_phone: p_phone.trim(),
    });
    return normalizeRpcResponse<CoopRequestStatusResult>(data, error);
  } catch (err: any) {
    return { ok: false, message: err?.message || "Unable to check request status." };
  }
}

export async function hitechCoopCancelRequest(
  p_request_no: string,
  p_phone: string
): Promise<HiTechRpcResult> {
  try {
    const { data, error } = await supabase.rpc("hitech_coop_cancel_request", {
      p_request_no: p_request_no.trim(),
      p_phone: p_phone.trim(),
    });
    return normalizeRpcResponse<HiTechRpcResult>(data, error);
  } catch (err: any) {
    return { ok: false, message: err?.message || "Unable to cancel request." };
  }
}

export async function hitechCoopLogin(
  p_coop_code: string,
  p_pin: string
): Promise<CoopLoginResult> {
  if (!isSupabaseConfigured) {
    return { ok: false, message: "Cannot reach the server. Check your connection." };
  }
  try {
    const { data, error } = await supabase.rpc("hitech_coop_login", {
      p_coop_code: p_coop_code.trim(),
      p_pin: p_pin.trim(),
    });
    return normalizeRpcResponse<CoopLoginResult>(data, error);
  } catch (err: any) {
    return {
      ok: false,
      message: formatConnectionErrorMessage(err?.message, "Cannot reach the server. Check your connection."),
    };
  }
}

export async function hitechCoopChangePin(
  p_coop_code: string,
  p_old_pin: string,
  p_new_pin: string
): Promise<HiTechRpcResult> {
  try {
    const { data, error } = await supabase.rpc("hitech_coop_change_pin", {
      p_coop_code: p_coop_code.trim(),
      p_old_pin: p_old_pin.trim(),
      p_new_pin: p_new_pin.trim(),
    });
    return normalizeRpcResponse<HiTechRpcResult>(data, error);
  } catch (err: any) {
    return {
      ok: false,
      message: formatConnectionErrorMessage(err?.message, "Cannot reach the server. Check your connection."),
    };
  }
}

export async function hitechCoopListRequests(
  p_coop_code: string,
  p_pin: string
): Promise<CoopListRequestsResult> {
  try {
    const { data, error } = await supabase.rpc("hitech_coop_list_requests", {
      p_coop_code: p_coop_code.trim(),
      p_pin: p_pin.trim(),
    });
    return normalizeRpcResponse<CoopListRequestsResult>(data, error);
  } catch (err: any) {
    return { ok: false, message: err?.message || "Unable to load cooperative requests." };
  }
}

export async function hitechCoopDecide(params: {
  p_coop_code: string;
  p_pin: string;
  p_request_no: string;
  p_decision: "approve" | "decline";
  p_officer_name: string;
  p_note: string;
}): Promise<CoopDecideResult> {
  try {
    const { data, error } = await supabase.rpc("hitech_coop_decide", {
      p_coop_code: params.p_coop_code.trim(),
      p_pin: params.p_pin.trim(),
      p_request_no: params.p_request_no.trim(),
      p_decision: params.p_decision,
      p_officer_name: params.p_officer_name.trim(),
      p_note: params.p_note.trim(),
    });
    return normalizeRpcResponse<CoopDecideResult>(data, error);
  } catch (err: any) {
    return { ok: false, message: err?.message || "Unable to submit cooperative decision." };
  }
}

export async function hitechCoopMarkPaid(params: {
  p_coop_code: string;
  p_pin: string;
  p_request_no: string;
  p_officer_name: string;
  p_payment_ref: string;
  p_amount: number;
}): Promise<HiTechRpcResult> {
  try {
    const { data, error } = await supabase.rpc("hitech_coop_mark_paid", {
      p_coop_code: params.p_coop_code.trim(),
      p_pin: params.p_pin.trim(),
      p_request_no: params.p_request_no.trim(),
      p_officer_name: params.p_officer_name.trim(),
      p_payment_ref: params.p_payment_ref.trim(),
      p_amount: params.p_amount,
    });
    return normalizeRpcResponse<HiTechRpcResult>(data, error);
  } catch (err: any) {
    return { ok: false, message: err?.message || "Unable to record payment claim." };
  }
}

export async function hitechShopListCoopRequests(
  p_code: string,
  p_pin: string,
  p_status: string | null = null
): Promise<ShopListCoopRequestsResult> {
  try {
    const { data, error } = await supabase.rpc("hitech_shop_list_coop_requests", {
      p_code: p_code.trim(),
      p_pin: p_pin.trim(),
      p_status,
    });
    return normalizeRpcResponse<ShopListCoopRequestsResult>(data, error);
  } catch (err: any) {
    return { ok: false, message: err?.message || "Unable to load cooperative requests." };
  }
}

export async function hitechShopReview(params: {
  p_code: string;
  p_pin: string;
  p_request_no: string;
  p_action: "quote" | "decline";
  p_unit_price: number;
  p_note: string;
}): Promise<ShopReviewResult> {
  try {
    const { data, error } = await supabase.rpc("hitech_shop_review", {
      p_code: params.p_code.trim(),
      p_pin: params.p_pin.trim(),
      p_request_no: params.p_request_no.trim(),
      p_action: params.p_action,
      p_unit_price: params.p_unit_price,
      p_note: params.p_note.trim(),
    });
    return normalizeRpcResponse<ShopReviewResult>(data, error);
  } catch (err: any) {
    return { ok: false, message: err?.message || "Unable to review cooperative request." };
  }
}

export async function hitechShopConfirmPayment(params: {
  p_code: string;
  p_pin: string;
  p_request_no: string;
  p_bank_ref: string;
  p_amount_received: number;
  p_note: string;
}): Promise<HiTechRpcResult> {
  try {
    const { data, error } = await supabase.rpc("hitech_shop_confirm_payment", {
      p_code: params.p_code.trim(),
      p_pin: params.p_pin.trim(),
      p_request_no: params.p_request_no.trim(),
      p_bank_ref: params.p_bank_ref.trim(),
      p_amount_received: params.p_amount_received,
      p_note: params.p_note.trim(),
    });
    return normalizeRpcResponse<HiTechRpcResult>(data, error);
  } catch (err: any) {
    return { ok: false, message: err?.message || "Unable to confirm payment." };
  }
}

export async function hitechShopRelease(params: {
  p_code: string;
  p_pin: string;
  p_request_no: string;
  p_approval_code: string;
  p_released_to: string;
}): Promise<HiTechRpcResult> {
  try {
    const { data, error } = await supabase.rpc("hitech_shop_release", {
      p_code: params.p_code.trim(),
      p_pin: params.p_pin.trim(),
      p_request_no: params.p_request_no.trim(),
      p_approval_code: params.p_approval_code.trim(),
      p_released_to: params.p_released_to.trim(),
    });
    return normalizeRpcResponse<HiTechRpcResult>(data, error);
  } catch (err: any) {
    return { ok: false, message: err?.message || "Unable to release item." };
  }
}

export async function hitechAdminAddCoop(params: {
  p_admin_code: string;
  p_admin_pin: string;
  p_code: string;
  p_name: string;
  p_reg_number: string;
  p_contact_name: string;
  p_contact_phone: string;
  p_pin: string;
}): Promise<HiTechRpcResult> {
  try {
    const { data, error } = await supabase.rpc("hitech_admin_add_coop", {
      p_admin_code: params.p_admin_code.trim(),
      p_admin_pin: params.p_admin_pin.trim(),
      p_code: params.p_code.trim(),
      p_name: params.p_name.trim(),
      p_reg_number: params.p_reg_number.trim(),
      p_contact_name: params.p_contact_name.trim(),
      p_contact_phone: params.p_contact_phone.trim(),
      p_pin: params.p_pin.trim(),
    });
    return normalizeRpcResponse<HiTechRpcResult>(data, error);
  } catch (err: any) {
    return { ok: false, message: err?.message || "Unable to add cooperative." };
  }
}

export async function hitechAdminSetCoopStatus(params: {
  p_admin_code: string;
  p_admin_pin: string;
  p_coop_code: string;
  p_status: "pending" | "verified" | "suspended";
}): Promise<HiTechRpcResult> {
  try {
    const { data, error } = await supabase.rpc("hitech_admin_set_coop_status", {
      p_admin_code: params.p_admin_code.trim(),
      p_admin_pin: params.p_admin_pin.trim(),
      p_coop_code: params.p_coop_code.trim(),
      p_status: params.p_status,
    });
    return normalizeRpcResponse<HiTechRpcResult>(data, error);
  } catch (err: any) {
    return { ok: false, message: err?.message || "Unable to update cooperative status." };
  }
}

export async function hitechAdminSetCoopPin(params: {
  p_admin_code: string;
  p_admin_pin: string;
  p_coop_code: string;
  p_new_pin: string;
}): Promise<HiTechRpcResult> {
  try {
    const { data, error } = await supabase.rpc("hitech_admin_set_coop_pin", {
      p_admin_code: params.p_admin_code.trim(),
      p_admin_pin: params.p_admin_pin.trim(),
      p_coop_code: params.p_coop_code.trim(),
      p_new_pin: params.p_new_pin.trim(),
    });
    return normalizeRpcResponse<HiTechRpcResult>(data, error);
  } catch (err: any) {
    return { ok: false, message: err?.message || "Unable to set cooperative PIN." };
  }
}

export async function hitechAdminSetCoopTerms(params: {
  p_admin_code: string;
  p_admin_pin: string;
  p_coop_code: string;
  p_discount_pct: number;
  p_service_charge_pct: number;
  p_platform_fee_pct: number;
}): Promise<HiTechRpcResult> {
  try {
    const { data, error } = await supabase.rpc("hitech_admin_set_coop_terms", {
      p_admin_code: params.p_admin_code.trim(),
      p_admin_pin: params.p_admin_pin.trim(),
      p_coop_code: params.p_coop_code.trim(),
      p_discount_pct: params.p_discount_pct,
      p_service_charge_pct: params.p_service_charge_pct,
      p_platform_fee_pct: params.p_platform_fee_pct,
    });
    return normalizeRpcResponse<HiTechRpcResult>(data, error);
  } catch (err: any) {
    return { ok: false, message: err?.message || "Unable to save cooperative percentages." };
  }
}

export async function hitechAdminListCoops(
  p_admin_code: string,
  p_admin_pin: string
): Promise<AdminListCoopsResult> {
  try {
    const { data, error } = await supabase.rpc("hitech_admin_list_coops", {
      p_admin_code: p_admin_code.trim(),
      p_admin_pin: p_admin_pin.trim(),
    });
    return normalizeRpcResponse<AdminListCoopsResult>(data, error);
  } catch (err: any) {
    return { ok: false, message: err?.message || "Unable to load cooperatives." };
  }
}

// -------------------------------------------------------------
// INVITE MY COOPERATIVE & HITECH PAYMENT SETTINGS
// -------------------------------------------------------------

export interface CoopInviteCreateResult extends HiTechRpcResult {
  code?: string;
  invite_code?: string;
  path?: string;
  share_text?: string;
  already_on_hitech?: boolean;
  coop_code?: string;
  coop_name?: string;
}

export interface CoopInvitePublicResult extends HiTechRpcResult {
  code?: string;
  coop_name?: string;
  demand_count?: number;
  status?: string;
}

export interface CoopInviteStatusResult extends HiTechRpcResult {
  code?: string;
  status?: string;
  label?: string;
  coop_name?: string;
  coop_code?: string;
}

export interface AdminCoopApplicationRecord {
  id?: string;
  application_id?: string;
  invite_code?: string;
  coop_name?: string;
  reg_number?: string;
  president?: string;
  secretary?: string | null;
  phone?: string;
  members?: number;
  invites_waiting?: number;
  demand_count?: number;
  certificate_path?: string;
  similar_existing?: boolean;
  similar_note?: string | null;
  status?: string;
  created_at?: string;
}

export interface AdminListCoopApplicationsResult extends HiTechRpcResult {
  applications?: AdminCoopApplicationRecord[];
}

export interface AdminVerifyCoopApplicationResult extends HiTechRpcResult {
  coop_code?: string;
  code?: string;
  requests_created?: number;
}

export interface CoopPayDetailsResult extends HiTechRpcResult {
  bank_name?: string;
  account_name?: string;
  account_number?: string;
  amount?: number | string | null;
  reference?: string;
  payment_ref?: string;
}

/**
 * Upload registration certificate to Supabase storage bucket `hitech-coop-certs`
 * under `applications/<random id>-<filename>`. Upload only; never reads back.
 */
export async function uploadCoopCertificate(file: File): Promise<{
  ok: boolean;
  path?: string;
  message?: string;
}> {
  try {
    const randomId =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    const safeName = (file.name || "certificate.jpg")
      .replace(/[^a-zA-Z0-9._-]/g, "_")
      .slice(0, 80);
    const objectPath = `applications/${randomId}-${safeName}`;

    const { error } = await supabase.storage
      .from("hitech-coop-certs")
      .upload(objectPath, file, {
        cacheControl: "3600",
        upsert: false,
      });

    if (error) {
      return {
        ok: false,
        message: error.message || "Could not upload registration certificate.",
      };
    }

    return { ok: true, path: objectPath };
  } catch (err: any) {
    return {
      ok: false,
      message: err?.message || "Could not upload registration certificate.",
    };
  }
}

export async function hitechCoopInviteCreate(params: {
  p_coop_name: string;
  p_officer_name: string;
  p_officer_phone: string;
  p_member_code: string;
  p_member_name: string;
  p_member_phone: string;
  p_item_note: string;
  p_product_ref: string;
  p_product_name: string;
  p_quoted_price: number;
  p_quantity: number;
  p_consent: boolean;
}): Promise<CoopInviteCreateResult> {
  try {
    const { data, error } = await supabase.rpc("hitech_coop_invite_create", {
      p_coop_name: params.p_coop_name.trim(),
      p_officer_name: params.p_officer_name.trim(),
      p_officer_phone: params.p_officer_phone.trim(),
      p_member_code: params.p_member_code.trim(),
      p_member_name: params.p_member_name.trim(),
      p_member_phone: params.p_member_phone.trim(),
      p_item_note: params.p_item_note.trim(),
      p_product_ref: params.p_product_ref.trim(),
      p_product_name: params.p_product_name.trim(),
      p_quoted_price: params.p_quoted_price,
      p_quantity: params.p_quantity,
      p_consent: params.p_consent,
    });
    return normalizeRpcResponse<CoopInviteCreateResult>(data, error);
  } catch (err: any) {
    return { ok: false, message: err?.message || "Unable to create cooperative invite." };
  }
}

export async function hitechCoopInvitePublic(
  p_code: string
): Promise<CoopInvitePublicResult> {
  try {
    const { data, error } = await supabase.rpc("hitech_coop_invite_public", {
      p_code: p_code.trim(),
    });
    return normalizeRpcResponse<CoopInvitePublicResult>(data, error);
  } catch (err: any) {
    return { ok: false, message: err?.message || "Unable to load cooperative invitation." };
  }
}

export async function hitechCoopInviteApply(params: {
  p_code: string;
  p_reg_number: string;
  p_president: string;
  p_secretary: string;
  p_phone: string;
  p_members: number;
  p_certificate_path: string;
}): Promise<HiTechRpcResult> {
  try {
    const { data, error } = await supabase.rpc("hitech_coop_invite_apply", {
      p_code: params.p_code.trim(),
      p_reg_number: params.p_reg_number.trim(),
      p_president: params.p_president.trim(),
      p_secretary: params.p_secretary.trim() || null,
      p_phone: params.p_phone.trim(),
      p_members: params.p_members,
      p_certificate_path: params.p_certificate_path.trim(),
    });
    return normalizeRpcResponse<HiTechRpcResult>(data, error);
  } catch (err: any) {
    return { ok: false, message: err?.message || "Unable to submit cooperative application." };
  }
}

export async function hitechCoopInviteStatus(
  p_code: string,
  p_phone: string
): Promise<CoopInviteStatusResult> {
  try {
    const { data, error } = await supabase.rpc("hitech_coop_invite_status", {
      p_code: p_code.trim(),
      p_phone: p_phone.trim(),
    });
    return normalizeRpcResponse<CoopInviteStatusResult>(data, error);
  } catch (err: any) {
    return { ok: false, message: err?.message || "Unable to check invite status." };
  }
}

export async function hitechAdminListCoopApplications(
  p_admin_code: string,
  p_admin_pin: string
): Promise<AdminListCoopApplicationsResult> {
  try {
    const { data, error } = await supabase.rpc("hitech_admin_list_coop_applications", {
      p_admin_code: p_admin_code.trim(),
      p_admin_pin: p_admin_pin.trim(),
    });
    return normalizeRpcResponse<AdminListCoopApplicationsResult>(data, error);
  } catch (err: any) {
    return { ok: false, message: err?.message || "Unable to load cooperative applications." };
  }
}

export async function hitechAdminVerifyCoopApplication(params: {
  p_admin_code: string;
  p_admin_pin: string;
  p_application_id: string;
  p_coop_code: string;
  p_pin: string;
  p_check_note: string;
}): Promise<AdminVerifyCoopApplicationResult> {
  try {
    const { data, error } = await supabase.rpc("hitech_admin_verify_coop_application", {
      p_admin_code: params.p_admin_code.trim(),
      p_admin_pin: params.p_admin_pin.trim(),
      p_application_id: params.p_application_id,
      p_coop_code: params.p_coop_code.trim() ? params.p_coop_code.trim().toUpperCase() : null,
      p_pin: params.p_pin.trim(),
      p_check_note: params.p_check_note.trim(),
    });
    return normalizeRpcResponse<AdminVerifyCoopApplicationResult>(data, error);
  } catch (err: any) {
    return { ok: false, message: err?.message || "Unable to verify cooperative application." };
  }
}

export async function hitechAdminRejectCoopApplication(params: {
  p_admin_code: string;
  p_admin_pin: string;
  p_application_id: string;
  p_reason: string;
}): Promise<HiTechRpcResult> {
  try {
    const { data, error } = await supabase.rpc("hitech_admin_reject_coop_application", {
      p_admin_code: params.p_admin_code.trim(),
      p_admin_pin: params.p_admin_pin.trim(),
      p_application_id: params.p_application_id,
      p_reason: params.p_reason.trim(),
    });
    return normalizeRpcResponse<HiTechRpcResult>(data, error);
  } catch (err: any) {
    return { ok: false, message: err?.message || "Unable to reject cooperative application." };
  }
}

export async function hitechAdminSetPaySettings(params: {
  p_admin_code: string;
  p_admin_pin: string;
  p_bank_name: string;
  p_account_name: string;
  p_account_number: string;
}): Promise<HiTechRpcResult> {
  try {
    const { data, error } = await supabase.rpc("hitech_admin_set_pay_settings", {
      p_admin_code: params.p_admin_code.trim(),
      p_admin_pin: params.p_admin_pin.trim(),
      p_bank_name: params.p_bank_name.trim(),
      p_account_name: params.p_account_name.trim(),
      p_account_number: params.p_account_number.trim(),
    });
    return normalizeRpcResponse<HiTechRpcResult>(data, error);
  } catch (err: any) {
    return { ok: false, message: err?.message || "Unable to save HiTech payment details." };
  }
}

export async function hitechCoopPayDetails(params: {
  p_coop_code: string;
  p_pin: string;
  p_request_no: string;
}): Promise<CoopPayDetailsResult> {
  try {
    const { data, error } = await supabase.rpc("hitech_coop_pay_details", {
      p_coop_code: params.p_coop_code.trim(),
      p_pin: params.p_pin.trim(),
      p_request_no: params.p_request_no.trim(),
    });
    return normalizeRpcResponse<CoopPayDetailsResult>(data, error);
  } catch (err: any) {
    return { ok: false, message: err?.message || "Unable to load HiTech payment details." };
  }
}

export const STOREFRONT_ENQUIRY_FALLBACK_WHATSAPP = "+2349052127886";

export interface StorefrontEnquiryWhatsappResult {
  ok: boolean;
  number: string;
  usedFallback: boolean;
  message?: string;
}

export async function hitechGetEnquiryWhatsapp(): Promise<StorefrontEnquiryWhatsappResult> {
  if (!isSupabaseConfigured) {
    return {
      ok: false,
      number: STOREFRONT_ENQUIRY_FALLBACK_WHATSAPP,
      usedFallback: true,
      message: "Could not load enquiry WhatsApp number; using fallback.",
    };
  }
  try {
    const { data, error } = await supabase.rpc("hitech_get_enquiry_whatsapp");
    if (error) {
      return {
        ok: false,
        number: STOREFRONT_ENQUIRY_FALLBACK_WHATSAPP,
        usedFallback: true,
        message: formatConnectionErrorMessage(
          error.message,
          "Could not load enquiry WhatsApp number; using fallback."
        ),
      };
    }
    const raw =
      typeof data === "string"
        ? data
        : Array.isArray(data) && typeof data[0] === "string"
        ? data[0]
        : data && typeof data === "object" && typeof (data as any).number === "string"
        ? (data as any).number
        : data && typeof data === "object" && typeof (data as any).hitech_get_enquiry_whatsapp === "string"
        ? (data as any).hitech_get_enquiry_whatsapp
        : "";
    const cleaned = raw.trim();
    if (!cleaned) {
      return {
        ok: false,
        number: STOREFRONT_ENQUIRY_FALLBACK_WHATSAPP,
        usedFallback: true,
        message: "Enquiry WhatsApp number is not set on server; using fallback.",
      };
    }
    return { ok: true, number: cleaned, usedFallback: false };
  } catch (err: any) {
    return {
      ok: false,
      number: STOREFRONT_ENQUIRY_FALLBACK_WHATSAPP,
      usedFallback: true,
      message: formatConnectionErrorMessage(
        err?.message,
        "Could not load enquiry WhatsApp number; using fallback."
      ),
    };
  }
}

export async function hitechAdminSetEnquiryWhatsapp(
  p_admin_code: string,
  p_admin_pin: string,
  p_number: string
): Promise<HiTechRpcResult> {
  if (!isSupabaseConfigured) {
    return { ok: false, message: "Cannot reach the server. Check your connection." };
  }
  try {
    const { data, error } = await supabase.rpc("hitech_admin_set_enquiry_whatsapp", {
      p_admin_code: p_admin_code.trim(),
      p_admin_pin: p_admin_pin.trim(),
      p_number: p_number.trim(),
    });
    return normalizeRpcResponse<HiTechRpcResult>(data, error);
  } catch (err: any) {
    return {
      ok: false,
      message: formatConnectionErrorMessage(
        err?.message,
        "Cannot reach the server. Check your connection."
      ),
    };
  }
}

export async function hitechLogStorefrontEnquiry(
  p_referral_code: string
): Promise<HiTechRpcResult> {
  if (!isSupabaseConfigured) {
    return { ok: false, message: "Cannot reach the server. Check your connection." };
  }
  try {
    const { data, error } = await supabase.rpc("hitech_log_storefront_enquiry", {
      p_referral_code: p_referral_code.trim(),
    });
    return normalizeRpcResponse<HiTechRpcResult>(data, error);
  } catch (err: any) {
    return {
      ok: false,
      message: formatConnectionErrorMessage(
        err?.message,
        "Cannot reach the server. Check your connection."
      ),
    };
  }
}

export const HITECH_CONTACT_FALLBACK_WHATSAPP = "+2349166241953";

export function normalizeHiTechContactNumber(raw?: string | null): string {
  const trimmed = String(raw || "").trim();
  if (!trimmed) return "";
  const digits = trimmed.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("0") && digits.length >= 10) {
    return `+234${digits.slice(1)}`;
  }
  if (digits.startsWith("234")) {
    return `+${digits}`;
  }
  return `+${digits}`;
}

export async function hitechGetContactWhatsapp(): Promise<StorefrontEnquiryWhatsappResult> {
  if (!isSupabaseConfigured) {
    return {
      ok: false,
      number: HITECH_CONTACT_FALLBACK_WHATSAPP,
      usedFallback: true,
      message: "Could not load HiTech contact WhatsApp number; using fallback.",
    };
  }
  try {
    const { data, error } = await supabase.rpc("hitech_get_contact_whatsapp");
    if (error) {
      return {
        ok: false,
        number: HITECH_CONTACT_FALLBACK_WHATSAPP,
        usedFallback: true,
        message: formatConnectionErrorMessage(
          error.message,
          "Could not load HiTech contact WhatsApp number; using fallback."
        ),
      };
    }
    const raw =
      typeof data === "string"
        ? data
        : Array.isArray(data) && typeof data[0] === "string"
        ? data[0]
        : data && typeof data === "object" && typeof (data as any).number === "string"
        ? (data as any).number
        : data && typeof data === "object" && typeof (data as any).hitech_get_contact_whatsapp === "string"
        ? (data as any).hitech_get_contact_whatsapp
        : "";
    const normalized = normalizeHiTechContactNumber(raw);
    if (!normalized) {
      return {
        ok: false,
        number: HITECH_CONTACT_FALLBACK_WHATSAPP,
        usedFallback: true,
        message: "HiTech contact WhatsApp number is not set on server; using fallback.",
      };
    }
    return { ok: true, number: normalized, usedFallback: false };
  } catch (err: any) {
    return {
      ok: false,
      number: HITECH_CONTACT_FALLBACK_WHATSAPP,
      usedFallback: true,
      message: formatConnectionErrorMessage(
        err?.message,
        "Could not load HiTech contact WhatsApp number; using fallback."
      ),
    };
  }
}

export async function hitechAdminSetContactWhatsapp(
  p_admin_code: string,
  p_admin_pin: string,
  p_number: string
): Promise<HiTechRpcResult> {
  if (!isSupabaseConfigured) {
    return { ok: false, message: "Cannot reach the server. Check your connection." };
  }
  try {
    const normalized = normalizeHiTechContactNumber(p_number) || p_number.trim();
    const { data, error } = await supabase.rpc("hitech_admin_set_contact_whatsapp", {
      p_admin_code: p_admin_code.trim(),
      p_admin_pin: p_admin_pin.trim(),
      p_number: normalized,
    });
    return normalizeRpcResponse<HiTechRpcResult>(data, error);
  } catch (err: any) {
    return {
      ok: false,
      message: formatConnectionErrorMessage(
        err?.message,
        "Cannot reach the server. Check your connection."
      ),
    };
  }
}
