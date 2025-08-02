"use client";
import { useState } from "react";

export default function GenerateVideo() {
  const [prompt, setPrompt] = useState("");

  const handleGenerate = () => {
    console.log(prompt);
  };

  return (
    <div className="p-6 bg-white rounded-xl shadow-md w-full max-w-xl mx-auto mt-10">
      <h2 className="text-xl font-bold mb-4">AI Video Generator</h2>

      <textarea
        value={prompt}
        onChange={(e) => setPrompt(e.target.value)}
        placeholder="Enter your video prompt here..."
        className="w-full h-32 p-3 border border-gray-300 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 mb-4"
      ></textarea>

      <button
        onClick={handleGenerate}
        className="w-full bg-blue-500 text-white py-2 px-4 rounded-lg hover:bg-blue-600 transition-colors"
      >
        Generate Video
      </button>
    </div>
  );
}
