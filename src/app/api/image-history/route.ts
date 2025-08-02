import { NextRequest, NextResponse } from "next/server";
import { createClient } from "../../../../supabase/server";

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();

    // Get the authenticated user
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 },
      );
    }

    // Fetch image history for the user
    const { data: imageHistory, error } = await supabase
      .from("ai_results")
      .select("id, result_url, prompt, created_at, metadata")
      .eq("user_id", user.id)
      .eq("generator_type", "image")
      .eq("status", "completed")
      .not("result_url", "is", null)
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) {
      console.error("Error fetching image history:", error);
      return NextResponse.json(
        { error: "Failed to fetch image history" },
        { status: 500 },
      );
    }

    // Transform the data to match the frontend interface
    const transformedHistory = imageHistory.map((item) => ({
      id: item.id,
      url: item.result_url,
      prompt: item.prompt || "No prompt available",
      aspectRatio: item.metadata?.aspectRatio || "1080x1080",
      timestamp: item.created_at,
      isFavorite: false, // TODO: Add favorites functionality later
    }));

    return NextResponse.json(transformedHistory);
  } catch (error: any) {
    console.error("Error in image history API:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
