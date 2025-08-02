import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders } from "@shared/cors.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    // Log environment status
    console.log("Environment check:", {
      supabaseUrl: Deno.env.get("SUPABASE_URL") ? "✓ Set" : "✗ Missing",
      serviceKey: Deno.env.get("SUPABASE_SERVICE_KEY") ? "✓ Set" : "✗ Missing",
      anonKey: Deno.env.get("SUPABASE_ANON_KEY") ? "✓ Set" : "✗ Missing",
    });

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_KEY") ?? "", // Use service key for admin operations
    );

    // Get the authenticated user from the request
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "Authorization header required" }),
        {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    // Verify user authentication
    const userSupabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      {
        global: {
          headers: { Authorization: authHeader },
        },
      },
    );

    const {
      data: { user },
      error: authError,
    } = await userSupabase.auth.getUser();

    if (authError || !user) {
      console.error("Authentication error:", authError);
      return new Response(
        JSON.stringify({ error: "Authentication required" }),
        {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    console.log(`Processing ZIP upload for user: ${user.id}`);

    // Parse the multipart form data
    const formData = await req.formData();
    const file = formData.get("file") as File;

    if (!file) {
      return new Response(JSON.stringify({ error: "No file provided" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    console.log("File details:", {
      name: file.name,
      size: file.size,
      type: file.type,
    });

    // Validate file
    if (!file.name.toLowerCase().endsWith(".zip")) {
      return new Response(
        JSON.stringify({ error: "Only ZIP files are allowed" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    const maxSize = 50 * 1024 * 1024; // 50MB
    if (file.size > maxSize) {
      return new Response(
        JSON.stringify({ error: "File size must be less than 50MB" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    // Generate unique filename
    const fileName = `${user.id}-${Date.now()}.zip`;
    const filePath = `ai-twin-zips/${fileName}`;

    console.log("Uploading to storage:", {
      filePath,
      bucket: "ai-twin-uploads",
    });

    // Ensure bucket exists
    const { data: buckets, error: bucketsError } =
      await supabase.storage.listBuckets();

    if (bucketsError) {
      console.error("Error listing buckets:", bucketsError);
      return new Response(
        JSON.stringify({
          error: "Failed to access storage service",
          details: bucketsError.message,
          code: "STORAGE_ACCESS_ERROR",
        }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    const bucketExists = buckets?.some(
      (bucket) => bucket.name === "ai-twin-uploads",
    );

    if (!bucketExists) {
      console.log("Creating ai-twin-uploads bucket...");
      const { error: createBucketError } = await supabase.storage.createBucket(
        "ai-twin-uploads",
        {
          public: true,
          allowedMimeTypes: ["application/zip", "application/x-zip-compressed"],
          fileSizeLimit: 52428800, // 50MB
        },
      );

      if (createBucketError) {
        console.error("Error creating bucket:", createBucketError);
        return new Response(
          JSON.stringify({
            error: "Failed to initialize storage bucket",
            details: createBucketError.message,
            code: "BUCKET_CREATION_ERROR",
            troubleshooting: {
              possibleCauses: [
                "Insufficient Supabase permissions",
                "Storage quota exceeded",
                "Invalid bucket configuration",
                "Network connectivity issues",
              ],
              recommendations: [
                "Check Supabase project settings",
                "Verify storage permissions",
                "Contact support if issue persists",
              ],
            },
          }),
          {
            status: 500,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          },
        );
      }
    }

    // Convert File to ArrayBuffer for upload
    const fileBuffer = await file.arrayBuffer();
    const uint8Array = new Uint8Array(fileBuffer);

    // Upload file to Supabase storage
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from("ai-twin-uploads")
      .upload(filePath, uint8Array, {
        contentType: "application/zip",
        cacheControl: "3600",
        upsert: true,
      });

    if (uploadError) {
      console.error("Upload error:", uploadError);
      return new Response(
        JSON.stringify({
          error: "Failed to upload file",
          details: uploadError.message,
        }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    console.log("File uploaded successfully:", uploadData);

    // Get public URL
    const { data: urlData } = supabase.storage
      .from("ai-twin-uploads")
      .getPublicUrl(filePath);

    if (!urlData?.publicUrl) {
      console.error("Failed to get public URL");
      return new Response(
        JSON.stringify({ error: "Failed to generate file URL" }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    console.log("Public URL generated:", urlData.publicUrl);

    // Verify file accessibility
    try {
      const verifyResponse = await fetch(urlData.publicUrl, { method: "HEAD" });
      if (!verifyResponse.ok) {
        throw new Error(`File not accessible: ${verifyResponse.status}`);
      }
      console.log("File accessibility verified");
    } catch (verifyError) {
      console.error("File verification failed:", verifyError);
      return new Response(
        JSON.stringify({
          error: "Uploaded file verification failed",
          details: verifyError.message,
        }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    return new Response(
      JSON.stringify({
        success: true,
        url: urlData.publicUrl,
        fileName: fileName,
        filePath: filePath,
        size: file.size,
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  } catch (error: any) {
    console.error("Error in upload-ai-twin-zip function:", error);
    return new Response(
      JSON.stringify({
        error: "Internal server error",
        details: error.message,
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  }
});
