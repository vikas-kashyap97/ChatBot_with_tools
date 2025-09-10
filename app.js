import Groq from "groq-sdk";
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

async function main() {
  const completion = await groq.chat.completions
    .create({
        temperature: 0.5,
        // top_p: 0.2,
        // stop: 'ga',
        // max_completion_tokens: 1000,
        // frequency_penalty: 1,
        // presence_penalty: 1,
        // response_format: {'type': 'json_object'},
        model: "llama-3.3-70b-versatile",
        temperature: 0,
        messages: [
            {
                role: "system",
                content: `Your name is Jarvis a smart review grader. You task is to analyse given review and return the sentiment.
                Classify the review sentiment as Positive, Negative or Neutral. You must return the result in valid JSON structure
                example: {"Sentiment: "Negative", "Positive" or "Neutral"}.
                `,
            },
             {
               role: "user",
               content: `Review: These headphones arrived quickly and look great, but the left earcup stopped working after a week of use.
               Sentiment:`,
             },
        ],
    })
    .then((chatCompletion) => {
      console.log(chatCompletion.choices[0].message.content);
    });
}

main();
