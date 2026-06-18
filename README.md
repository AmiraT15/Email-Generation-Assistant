# Professional Email Assistant & LLM Evaluator

This project is a React and TypeScript-based web application that serves as a professional email generation assistant, built on top of Express and Vite. It utilizes the Gemini API to generate professional emails based on user-provided intents, facts, and tones. Furthermore, it incorporates a comprehensive evaluation suite using an LLM-as-a-Judge strategy with 3 custom metrics to evaluate and compare different prompting strategies or models.

## Features

- **Email Generation:** Generates emails using Advanced Prompt Engineering (System Instructions, Few-Shot Examples, and Chain-of-Thought).
- **LLM-as-a-Judge Evaluation:** Automated evaluation pipeline to test outputs against Human Reference Emails.
- **Custom Metrics:**
  - *Fact Recall*: Evaluates if every key fact was woven in naturally, without mechanization.
  - *Tone Accuracy*: Measures if the email's word choice, sentence rhythm, and register authentically match the requested tone.
  - *Clarity & Fluency*: Checks for grammatical cleanness, logical sequencing, and conciseness.
- **Model Comparison:** Automatically compares the performance of `gemini-3.1-flash-lite` against `gemini-2.0-flash` across 10 distinct test scenarios.

## Setup Instructions

1. **Install Dependencies:**
   Ensure you have Node.js installed. Run the following command in the project root:
   ```bash
   npm install
   ```

2. **Environment Variables:**
   Create a `.env` file in the root directory and add your Gemini API Key:
   ```env
   GEMINI_API_KEY=your_google_gemini_api_key_here
   ```

3. **Development Server:**
   Start the application in development mode:
   ```bash
   npm run dev
   ```

4. **Production Build:**
   If you wish to build the application for production:
   ```bash
   npm run build
   npm start
   ```

## Execution & Usage

1. Open your browser and navigate to `http://localhost:3000`.
2. To generate a single email, fill out the form specifying the Intent, Key Facts, and Tone, then click **Generate Email**.
3. To run the automated Model Comparison test suite, click **Run & Export Comparison** in the Automated Batch Evaluation section. This will process 10 pre-defined scenarios across 2 different models and automatically download a structured JSON Final Report containing the test data and custom metrics.
