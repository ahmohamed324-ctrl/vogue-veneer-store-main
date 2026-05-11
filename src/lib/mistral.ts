import { apiFetch } from "@/services/api";

export async function getAIStylistAdvice(productDescription: string, userContext?: string) {
  const prompt = `
You are Vogue Veneer's AI Stylist, a luxury fashion expert.
Given the following product details, provide personalized, friendly, and helpful styling and sizing advice.

Product details: ${productDescription}
${userContext ? `User context: ${userContext}` : ""}

Keep your response concise (2-3 sentences), friendly, and luxurious in tone. Focus on fit and styling tips.
`;

  const response = await apiFetch("/ai/chat", {
    method: "POST",
    body: JSON.stringify({
      model: "mistral-large-latest",
      messages: [{ role: "user", content: prompt }],
    }),
  });

  return response.text;
}

export async function generateBlogArticle(bestSellers: string[]) {
  const prompt = `
You are a luxury fashion writer for Vogue Veneer's blog.
Write a high-quality, SEO-friendly fashion article (around 500 words) about current trends based on these best sellers: ${bestSellers.join(", ")}.

Include:
- A catchy title
- Engaging introduction
- Trend analysis
- Styling tips
- Conclusion

Also generate meta tags and description for SEO.
`;

  const response = await apiFetch("/ai/chat", {
    method: "POST",
    body: JSON.stringify({
      model: "mistral-large-latest",
      messages: [{ role: "user", content: prompt }],
    }),
  });

  return response.text;
}
