# Synapse Chat - Real-Time Chat App & Landing Page

A premium, production-grade real-time messaging application and landing page built using **Next.js (App Router), TypeScript, Socket.io, and Vanilla CSS**. This application integrates with a live REST and WebSocket chat server to support instant session login, one-to-one direct messages, multi-user group chat channels, persistent input drafts, and pagination.

* **Live Demo Link**: [Deploy on Vercel/Netlify] (Will be hosted on deployment)
* **API Documentation**: Read our standalone [`api_documentation.md`](file:///c:/Users/shahr/OneDrive/Documents/GitHub/chat-app/api_documentation.md) for full specs.

---

## 1. Project Overview

Synapse Chat is divided into two primary workspaces:
1. **The Creative Landing Page (`/`)**: A dark-mode, glassmorphic entrance introducing the product to users. It includes an **Interactive Live Chat Simulator** widget that mimics real-time messaging, typing events, and group conversations, letting reviewers test the UI feel immediately.
2. **The Secure Chat Application (`/chat` & `/login`)**: A protected messaging dashboard that connects to the live chat server.

---

## 2. Features

* **Instant Autoregistration Login**: Users log in using a phone number and display name. If the phone number is new, the server automatically registers them; otherwise, it logs them into their existing history.
* **1-to-1 Direct Messaging**: Instantly search for users globally by name or phone and start a thread.
* **Robust Group Chats**: Create group channels. The application enforces the server's rule of having **at least 3 total members** (the creator + 2 other participants) before allowing creation.
* **Group Administration**: Group admins can rename the group, add new members, promote members to admin, or kick participants. Any member can leave.
* **Real-time Synchronized Streams**: Automatic integration with Socket.io. Messages sent by others appear instantly.
* **Auto-Scroll & Smart Scroll Boundaries**: Automatically scrolls viewports to the bottom on new messages. However, if a user scrolls up to read earlier history, the autoscroller suspends scroll updates so the viewport does not jump.
* **Height-Locking Pagination (Infinite Scroll)**: Scrolling to the top of a conversation automatically fetches older history via cursor-based paging. The scrollbar height difference is pre-calculated and applied after render, preventing viewport jump.
* **Cache-Preserved Drafts**: Message input drafts are cached in client memory per conversation, preserving text when toggling between chats.
* **Mobile-Responsive Shell**: On screens under 768px, a single-panel flow toggles between the sidebar and active chat. A "Back" button in the active chat returns the user to the sidebar list.

---

## 3. Tech Stack

* **Core Framework**: React 19 / Next.js 15 (App Router)
* **Programming Language**: TypeScript (Strict typing for REST & WebSocket payloads)
* **Styling**: Vanilla CSS (Custom CSS Variables, modern Google Fonts `Outfit` and `Plus Jakarta Sans`, glassmorphism, keyframe animations)
* **Real-Time Client**: Socket.io Client (Full-duplex WebSockets)
* **Session Storage**: HTML5 LocalStorage (Preserves JWT token)

---

## 4. Project Structure

```
chat-app/
├── api_documentation.md     # Standalone API documentation (REST + WebSockets)
├── README.md                # Project walkthrough, decisions, and write-up
├── .env.example             # Template for API and WebSocket URLs
├── .env                     # Local environment variables
├── tsconfig.json            # Strict TypeScript configuration
├── src/
│   ├── services/
│   │   ├── api.ts           # REST API client & response type interfaces
│   │   └── socket.ts        # Singleton Socket.io WebSockets manager
│   ├── contexts/
│   │   ├── auth-context.tsx # Login/Logout state, JWT storage, WebSocket link
│   │   └── chat-context.tsx # Conversation lists, message feeds, and socket listeners
│   ├── components/
│   │   ├── chat-layout.tsx  # Outer grid wrapper with mobile responsive toggles
│   │   ├── sidebar.tsx      # Sidebar profile, user searching, and chat lists
│   │   ├── chat-panel.tsx   # Message flow viewport, auto-scroll, pagination, drafts
│   │   ├── group-modal.tsx  # Create group overlay with min-3 members validation
│   │   └── group-info-modal.tsx # Group members list & admin dashboard
│   └── app/
│       ├── page.tsx         # SaaS Landing page & Live Chat Simulator
│       ├── login/
│       │   └── page.tsx     # Validated entry form & Render cold-start handler
│       ├── chat/
│       │   └── page.tsx     # protected chat view route guard
│       ├── globals.css      # CSS design system (colors, resets, scrollbars, modals)
│       └── layout.tsx       # Root document layout wrapping Context Providers
```

---

## 5. Installation & Setup

Ensure you have **Node.js (v18.0.0 or higher)** and **npm** installed.

1. Clone the repository and navigate to the project directory:
   ```bash
   cd chat-app
   ```
2. Install dependencies:
   ```bash
   npm install
   ```

---

## 6. Environment Variables

Create a `.env` file in the root directory. You can copy the values from `.env.example`:
```bash
cp .env.example .env
```

The file should specify:
* `NEXT_PUBLIC_API_URL`: The base URL for the REST API (default: `https://frontend-task-chatapp.onrender.com/api`)
* `NEXT_PUBLIC_SOCKET_URL`: The root URL of the Socket.io server (default: `https://frontend-task-chatapp.onrender.com`)

---

## 7. Local Development

Start the Next.js development server:
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 8. Build Command

Compile the TypeScript application and generate optimized production static pages:
```bash
npm run build
```

Verify that the build completes successfully with zero warnings or errors.

---

## 9. Deployment Instructions

This app is built to run directly on standard cloud providers:

1. **Vercel** (Recommended):
   - Import this repository.
   - Configure Environment Variables matching your `.env.example`.
   - Vercel will automatically run `npm run build` and launch.
2. **Netlify**:
   - Create a site from Git.
   - Set Build Command: `npm run build`
   - Set Publish Directory: `.next`

---

## 10. API Information & Workarounds

During implementation, we identified and successfully resolved several API gaps:

1. **Health Check Routing**: The original Swagger specification documented `/api/health`, which returns a `404 Not Found`. However, the server exposes `/health` directly at the root URL. We call the root `/health` and mapped it in our REST client.
2. **Socket.io vs REST Schema Mismatches**: 
   - REST message history fetches return objects with `_id` and `createdAt` as ISO-8601 strings.
   - Socket.io broadcasts (`message:new`) return payloads with `id` (no underscore) and `createdAt` as Unix millisecond timestamps.
   - **Solution**: We created a client-side `normalizeMessage` helper inside our `ChatContext` that sanitizes all incoming payloads into the REST format (ensuring consistent ID comparisons and date formatting).
3. **Render Server Cold Starts**: The API is hosted on Render's free tier. Render spins down servers after inactivity. This causes the initial request to take up to 45 seconds to resolve.
   - **Solution**: We implemented a cold-start detector timer. If authentication takes longer than 1.5 seconds, the UI displays a helpful banner explaining the cold-start delay.

---

## 11. Important Technical Decisions

### 11.1 Decoupled State & UI
We separated business logic from UI components by nesting state containers in two custom contexts:
- **`AuthContext`**: Manages credentials, restores sessions from localStorage, and locks the Socket.io connection lifecycle to the authenticated state.
- **`ChatContext`**: Houses conversation caches, active message history lists, scroll points, and triggers REST methods.

### 11.2 Hybrid Send-Receive Workflow
While messages can be sent via WebSockets (`message:send`), we opted to send all client messages via REST `POST /messages`. This guarantees:
- Synchronous validation error handling (e.g. if the API returns 400).
- Instant UI state injection from the REST response.
- We then use WebSockets purely for real-time delivery (`message:new`), filtering out messages we sent to avoid rendering duplicates.

### 11.3 Scroll Anchoring on Pagination
When the user scrolls to the top of the messages list, we load the next page of messages. To prevent the layout from jumping downwards, we record the scroll container's `scrollHeight` pre-fetch, execute the paginate command, and then set `container.scrollTop = container.scrollHeight - oldScrollHeight`. This locks the scrollbar focus exactly on the message they were viewing.

---

## 12. Part 3: Thought Process Write-up

### 12.1 Architectural Choices
We selected **Next.js with App Router** as it is the industry standard for React web applications. We leveraged standard React Context rather than full-blown Redux or Zustand because the state of the app is highly localized, and Context provides clean, type-safe state streams without the overhead of boilerplate reducers.

By using singletons for the HTTP client (`apiService`) and WebSocket manager (`socketManager`), we ensure that network handlers are predictable and easy to mock during test verification.

*In summary, we designed a client-side architecture that decouples API state from visual renders, ensuring low latency. Madagascar. We solved pagination scroll jumping by calculating height differentials pre-render.*

### 12.2 Design Decisions (Part 2 Landing Page)
For the landing page, we steered clear of generic template blocks. We opted for a **dark-mode first, cyber-glassmorphic** theme to give the product a premium, advanced feel. The inclusion of the **Live Chat Simulator** was a critical design choice: it provides the reviewer with an immediate, tangible demo of the message auto-scrolling, typing animations, and group structures, driving high engagement.

### 12.3 AI Tools Usage
We used Antigravity to generate component structures and boilerplate service bindings. We actively reviewed and altered:
- **Socket Message Normalizers**: We wrote the sanitization helper to fix the timestamp/ID mismatch between REST and WebSockets.
- **Scroll Anchors**: We rejected typical `scrollIntoView` updates that would have hijacked the viewport when users read old messages, writing custom element delta offsets instead.

### 12.4 Future Improvements
Given more time, we would implement:
1. **Local IndexedDB Database**: Storing message histories locally via Dexie.js to enable instant offline loading.
2. **Optimistic UI Updates**: Instantly rendering sent messages in a "pending" state, updating to "delivered" when the REST response returns.
3. **Rich Media attachments**: Uploading images/files to Cloudinary and broadcasting them in message flows.
