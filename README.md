# StudyRush

Mobile-first Next.js 16 + Tailwind CSS v4 PWA where students upload PDF study materials, generate AI quiz tournaments with Gemini, and compete in real-time multiplayer rooms powered by Supabase.

## Architecture

```mermaid
flowchart TD
    User((Host or Player)) --> Proxy["Proxy Auth Guard (proxy.ts / middleware.ts)"]

    subgraph WebApp["Web App (Next.js App Router)"]
        Landing["Landing (app/page.tsx)"]
        Auth["Auth Pages (app/auth/*)"]
        DashboardPage["Dashboard Server Page (app/dashboard/page.tsx)"]
        DashboardView["Dashboard UI (DashboardView.tsx)"]
        Profile["Profile (app/profile/page.tsx)"]
        Create["Create Room & PDF Upload (app/create/page.tsx)"]
        Join["Join Room (app/join/page.tsx)"]
    end

    Proxy --> WebApp
    Auth -->|"signIn / signUp / OAuth"| BrowserClient["Supabase Browser Client (lib/supabase/client.ts)"]
    DashboardPage -->|"get_my_dashboard_stats"| ServerClient["Supabase Server Client (lib/supabase/server.ts)"]
    DashboardPage --> DashboardView
    DashboardView -->|"signOut"| BrowserClient
    Profile -->|"getUser"| ServerClient

    subgraph QuestionGen["AI Question Generation"]
        SignedUrlAPI["POST /api/get-signed-url"]
        StartGenAPI["POST /api/start-generation"]
        GenQuestions["Gemini Generator (lib/gemini/generateQuestions.ts)"]
    end

    Create -->|"createTournamentShellAction"| Actions["Tournament & PDF Actions (lib/game/actions.ts)"]
    Create -->|"1. request signed URL"| SignedUrlAPI -->|"getSignedUploadUrlAction"| Actions
    Create -->|"2. direct PUT PDF"| Storage[("Supabase Storage (study-materials)")]
    Create -->|"3. trigger generation"| StartGenAPI -->|"startQuestionGenerationAction"| Actions
    Actions -->|"download PDF"| Storage
    Actions -->|"generate MCQs"| GenQuestions -->|"File API + generateContent"| GeminiAPI[["Google Gemini API"]]

    subgraph Gameplay["Tournament Gameplay"]
        Room["Room Dispatcher (app/room/[code]/page.tsx)"]
        Hook["Live Game State (lib/game/useGameRoom.ts)"]
        Engine["Engine Adapter (lib/game/engine.ts)"]
        Lobby["LobbyView.tsx"]
        Question["QuestionView.tsx"]
        Timer["QuestionTimer.tsx"]
        Reveal["RevealView.tsx"]
        Final["FinalView.tsx"]
    end

    User -->|"opens /room/[code]"| Room
    Room --> Hook
    Room --> Lobby & Question & Reveal & Final
    Question --> Timer
    Join -->|"joinTournament"| Engine
    Hook -->|"start / submit / advance"| Engine
    Engine --> Actions
    Hook -->|"Realtime + queries"| BrowserClient

    subgraph Coins["Coins & Wallet"]
        WalletPage["Wallet Page (app/wallet/page.tsx)"]
        CoinAPIs["Coin API Routes (/api/coins/*)"]
        CoinConfig["Coin Packs (lib/coins/config.ts)"]
        CoinActions["Coin Actions (lib/coins/actions.ts)"]
    end

    WalletPage -->|"lists packs"| CoinConfig
    WalletPage -->|"balance / checkout / verify"| CoinAPIs
    CoinAPIs -->|"reads packs"| CoinConfig
    CoinAPIs -->|"wallet RPCs"| CoinActions
    CoinAPIs -->|"verify live payment"| Paystack[["Paystack API"]]

    Actions -->|"SECURITY DEFINER RPCs"| Supabase[("Supabase Postgres + RLS")]
    CoinActions -->|"SECURITY DEFINER RPCs"| Supabase
    ServerClient --> Supabase
    BrowserClient --> Supabase
```

## Getting Started

1. **Install dependencies**

   ```bash
   npm ci
   ```

2. **Configure environment variables** in `.env.local`:

   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `GEMINI_API_KEY`
   - `GEMINI_MODEL` (optional, defaults to `gemini-2.5-flash`)
   - `PAYSTACK_SECRET_KEY` (required for live coin-pack purchases; purchases are disabled if missing)
   - `SUPABASE_SERVICE_ROLE_KEY` (required for securely crediting verified purchases; keep server-only)

3. **Run Supabase migrations** in `supabase/migrations/` in chronological order, including `20261129000000_verified_paystack_coin_purchases.sql` and `20261129000001_tournament_material_storage_policies.sql`.

4. **Verify & run locally**

   ```bash
   npm run typecheck
   npm run lint
   npm run build
   npm run dev
   ```

Open [http://localhost:3000](http://localhost:3000) in your browser.
