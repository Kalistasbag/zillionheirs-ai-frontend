import { NextRequest, NextResponse } from "next/server";
import Replicate from "replicate";
import { supabase } from "../../../../supabase/supabase";

const replicate = new Replicate({
  auth: process.env.REPLICATE_API_TOKEN,
});

export async function POST(request: NextRequest) {
  try {
    const { imageUrl, audioUrl, userId } = await request.json();

    if (!imageUrl || !audioUrl) {
      return NextResponse.json(
        { error: "Image URL and audio URL are required" },
        { status: 400 },
      );
    }

    if (!process.env.REPLICATE_API_TOKEN) {
      return NextResponse.json(
        { error: "Replicate API token not configured" },
        { status: 500 },
      );
    }

    // Store initial record
    const { data: aiResult, error: dbError } = await supabase
      .from("ai_results")
      .insert({
        user_id: userId,
        generator_type: "ai_twin",
        model_used: "cjwbw/sadtalker",
        status: "processing",
        metadata: {
          image_url: imageUrl,
          audio_url: audioUrl,
        },
      })
      .select()
      .single();

    if (dbError) {
      console.error("Database error:", dbError);
      return NextResponse.json(
        { error: "Failed to store generation request" },
        { status: 500 },
      );
    }

    // Generate AI twin using SadTalker
    const output = await replicate.run("cjwbw/sadtalker", {
      input: {
        source_image: imageUrl,
        driven_audio: audioUrl,
        still: false,
        preprocess: "crop",
        enhancer: "gfpgan",
      },
    });

    // Update record with result
    const { error: updateError } = await supabase
      .from("ai_results")
      .update({
        result_url: output,
        status: "completed",
        updated_at: new Date().toISOString(),
      })
      .eq("id", aiResult.id);

    if (updateError) {
      console.error("Update error:", updateError);
    }

    return NextResponse.json({
      status: "completed",
      result_url: output,
      model_used: "cjwbw/sadtalker",
      created_at: aiResult.created_at,
    });
  } catch (error) {
    console.error("Error generating AI twin:", error);
    return NextResponse.json(
      { error: "Failed to generate AI twin" },
      { status: 500 },
    );
  }
}
