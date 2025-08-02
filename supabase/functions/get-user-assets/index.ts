import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders } from "@shared/cors.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      {
        global: {
          headers: { Authorization: req.headers.get("Authorization")! },
        },
      },
    );

    // Get the authenticated user
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: "Authentication required" }),
        {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    // Fetch all user assets from ai_results table
    const { data: assets, error } = await supabase
      .from("ai_results")
      .select(
        "id, result_url, prompt, created_at, generator_type, metadata, model_used",
      )
      .eq("user_id", user.id)
      .eq("status", "completed")
      .not("result_url", "is", null)
      .order("created_at", { ascending: false })
      .limit(100);

    if (error) {
      console.error("Error fetching user assets:", error);
      return new Response(JSON.stringify({ error: "Failed to fetch assets" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Transform the data to match the frontend interface
    const transformedAssets = assets.map((item) => {
      let type = "image";
      let title = "Untitled Creation";

      // Map generator types to display types
      switch (item.generator_type) {
        case "image":
          type = "image";
          title = item.prompt
            ? `${item.prompt.substring(0, 30)}...`
            : "AI Generated Image";
          break;
        case "video":
          type = "video";
          title = item.prompt
            ? `${item.prompt.substring(0, 30)}...`
            : "AI Generated Video";
          break;
        case "logo":
          type = "logo";
          title = item.prompt
            ? `${item.prompt.substring(0, 30)}...`
            : "AI Generated Logo";
          break;
        case "ai-twin":
          type = "ai-twin";
          title = item.prompt
            ? `${item.prompt.substring(0, 30)}...`
            : "AI Twin Creation";
          break;
        case "ebook":
          type = "ebook";
          title = item.prompt
            ? `${item.prompt.substring(0, 30)}...`
            : "AI Generated E-Book";
          break;
        default:
          type = "image";
          title = item.prompt
            ? `${item.prompt.substring(0, 30)}...`
            : "AI Creation";
      }

      return {
        id: item.id,
        type,
        title,
        thumbnail: item.result_url,
        createdAt: item.created_at,
        prompt: item.prompt || "No prompt available",
        downloadUrl: item.result_url,
        metadata: {
          aspectRatio: item.metadata?.aspectRatio || "1:1",
          model: item.model_used || "Unknown",
          ...item.metadata,
        },
      };
    });

    return new Response(JSON.stringify(transformedAssets), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: any) {
    console.error("Error in get-user-assets function:", error);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
