AuraFit AI Chat Authentication Fix

What changed:
- Login and registration now require a successful response from the AuraFit backend and a server-issued JWT.
- The old offline fallback could display a signed-in profile without a valid JWT. This caused the AI chat to remain locked even after the page looked logged in.
- The chatbot now explains when an old local-only session needs to be refreshed and provides a Log In Again link.
- Authentication error messages are in English.
- Existing blue AuraFit chat styling and multilingual AI prompt are retained.

Deploy:
1. Extract this ZIP and deploy the complete project to Render.
2. Keep the existing Render environment variables, especially GEMINI_API_KEY and JWT_SECRET. Do not upload a .env file.
3. After deployment, open the website, log out if a previous local session is still shown, then log in again once. This creates a secure server token in the browser.
4. Open AuraFit Assistant and test a message. It should now be enabled.

Important:
- AI chat requires a valid account and a working backend.
- GEMINI_API_KEY must be set in Render Environment Variables for AI replies to work.
