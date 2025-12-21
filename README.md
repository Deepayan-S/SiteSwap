# PixelTwin - AI Website Cloner & Editor

PixelTwin is a powerful Next.js application that allows you to clone existing websites, modify their content using AI, and completely swap their themes while preserving the original layout.

## Features

- **Website Cloning**: Clone any public website by URL (fetches HTML/CSS/JS).
- **AI Thematic Swap**: Instantly completely rewrite a website's text and imagery for a new business domain (e.g., turn a "Dentist" site into a "Gym" site) while keeping the exact layout structure. **Powered by Gemini 2.5 Flash**.
- **Visual Editor**: Click-and-edit interface for text and images.
- **AI Overhaul**: Request broad design or content changes via AI prompts.
- **Project Export**: Download your modified site as a completely standalone `.zip` file.
- **Secure Key Management**: Bring your own Gemini API Key via the UI.

## Tech Stack

- **Framework**: Next.js 14+ (App Router)
- **AI**: Google Gemini API (Gemini 2.5 Flash)
- **Styling**: Tailwind CSS + Shadcn UI
- **Icons**: Lucide React
- **Parsing**: Cheerio

## Getting Started

### Prerequisites

- Node.js 18+
- A Google Gemini API Key

### Installation

1.  Clone the repository:
    ```bash
    git clone https://github.com/your-username/pixeltwin.git
    cd pixeltwin
    ```

2.  Install dependencies:
    ```bash
    npm install
    ```

3.  Set up Environment Variables (Optional but recommended for dev):
    *   Create a `.env.local` file in the root directory.
    *   Add your Gemini API Key:
        ```bash
        GEMINI_API_KEY=your_api_key_here
        ```

4.  Run the development server:
    ```bash
    npm run dev
    ```

5.  Open [http://localhost:3000](http://localhost:3000) in your browser.

## Configuration & Security

### API Key Management

You can configure the Gemini API Key in two ways:

1.  **Environment Variable (Server-Side)**: Set `GEMINI_API_KEY` in `.env.local`. This is used by default if no client key is provided.
2.  **Client-Side Override (Recommended for Users)**: Click the **Settings (Gear Icon)** in the Editor UI to enter your own API key. This key is stored securely in your browser's `localStorage` and sent via headers (`x-gemini-api-key`) to the backend.

> **Security Note**: This project includes a `.gitignore` file that prevents `.env` files and local logs from being committed. **NEVER** commit your API keys to version control. Always use the `.env.local` file or the UI settings.

### AI Safety

- The **Thematic Swap** feature uses strict "Truncation Detection" to ensure the AI does not accidentally delete parts of the website layout.
- The default model is **Gemini 2.5 Flash** for high speed and quality.

## License

[MIT](LICENSE)
