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

    // Get user data from users table
    const { data: userData, error: userError } = await supabase
      .from("users")
      .select("credits, subscription")
      .eq("user_id", user.id)
      .single();

    // Get all user assets
    const { data: assets, error: assetsError } = await supabase
      .from("ai_results")
      .select("id, generator_type, created_at, status")
      .eq("user_id", user.id)
      .eq("status", "completed");

    if (assetsError) {
      console.error("Error fetching assets:", assetsError);
      return new Response(JSON.stringify({ error: "Failed to fetch assets" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Calculate metrics
    const totalAssets = assets?.length || 0;

    // Assets created this week
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    const assetsThisWeek =
      assets?.filter((asset) => new Date(asset.created_at) > weekAgo).length ||
      0;

    // AI tools used (unique generator types)
    const aiToolsUsed =
      new Set(assets?.map((asset) => asset.generator_type)).size || 0;

    // Count by asset type
    const imageCount =
      assets?.filter((asset) => asset.generator_type === "image").length || 0;
    const videoCount =
      assets?.filter((asset) => asset.generator_type === "video").length || 0;
    const ebookCount =
      assets?.filter((asset) => asset.generator_type === "ebook").length || 0;
    const aiTwinCount =
      assets?.filter((asset) => asset.generator_type === "ai-twin").length || 0;
    const logoCount =
      assets?.filter((asset) => asset.generator_type === "logo").length || 0;

    // Calculate total logins/sessions (simplified - using total assets as proxy for now)
    // In a real implementation, you'd track login sessions separately
    const totalSessions = Math.max(1, Math.ceil(totalAssets / 2) + 5); // Rough estimate with base sessions

    // Monthly credits calculation
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();
    const monthStart = new Date(currentYear, currentMonth, 1);

    const assetsThisMonth =
      assets?.filter((asset) => new Date(asset.created_at) >= monthStart)
        .length || 0;

    // Assume each asset costs 1 credit, adjust based on your pricing model
    const creditsUsedThisMonth = assetsThisMonth;
    const totalMonthlyCredits =
      userData?.subscription === "premium"
        ? 1000
        : userData?.subscription === "standard"
          ? 500
          : 100;

    const stats = {
      totalAssets,
      assetsThisWeek,
      aiToolsUsed,
      totalSessions,
      imageCount,
      videoCount,
      ebookCount,
      aiTwinCount,
      logoCount,
      creditsUsedThisMonth,
      totalMonthlyCredits,
      subscription: userData?.subscription || "free",
    };

    return new Response(JSON.stringify(stats), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: any) {
    console.error("Error in get-user-stats function:", error);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
