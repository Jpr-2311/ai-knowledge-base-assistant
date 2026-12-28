# Debug Notes

<!-- Add real issues as they happen: Problem, Root cause, Investigation, Solution. -->

## 1. npm install failed with 403 Forbidden

**Problem:** `npm install` in `backend` stopped with `E403 Forbidden` while downloading `whatwg-url-15.1.0.tgz` from registry.npmjs.org.

**Root cause:** The college Wi-Fi network restricts the request.

**Investigation:** The error named a single package download from the public registry. I then changed networks, from college Wi-Fi to a mobile hotspot.

**Solution:** Installed the dependencies over the mobile hotspot.

## 2. MongoDB "Invalid connection string"

**Problem:** The API exited at startup with `Could not connect to MongoDB: Invalid connection string`.

**Root cause:** The database password contained a symbol that has a special meaning in a connection URI and was not percent-encoded.

**Investigation:** Checked the format of `MONGODB_URI` without printing the secret. The value contained two `@` characters instead of one.

**Solution:** Removed the unencoded symbol from the connection string (URI passwords must use letters and numbers, or percent-encoding such as `%40` for `@`).

## 3. MongoDB Atlas refused the connection after changing networks

**Problem:** With a valid connection string, the API still reported that it could not connect to any server in the Atlas cluster.

**Root cause:** I had moved from college Wi-Fi to a mobile hotspot, which changed my public IP. The error pointed to the Atlas IP Access List.

**Investigation:** Read the error message and checked the IP Access List in Atlas.

**Solution:** Allowed the current network in the IP Access List, waited for the entry to become active and restarted the API.

## 4. Gemini rejected a valid API key

**Problem:** Asking a question failed with `API key not valid`, although the key in `.env` was accepted when tested directly.

**Root cause:** An older `GEMINI_API_KEY` was already set in the terminal's environment. `dotenv` does not overwrite existing variables, so the app used the old key.

**Investigation:** A temporary script loaded the key the same way the app does and printed only its length and source, never the value. It showed a 39-character key set outside `.env`, while the key in `.env` had 53 characters.

**Solution:** Removed the variable from the terminal session with `Remove-Item Env:GEMINI_API_KEY`. All key checks then used the key from `.env`.
