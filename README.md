# OSRS Trader — Grand Exchange Simulation Terminal

A paper-trading simulator using real OSRS Grand Exchange prices from the OSRS Wiki API.
Trade items using spot orders, shorts, options (calls/puts), limit orders and stop losses.

## Prerequisites

- .NET 9 SDK — https://dotnet.microsoft.com/download
- Node.js 18+ — https://nodejs.org

## Quick Start

### 1. Backend

```bash
cd backend/OsrsTrader.Api
dotnet restore
dotnet run
```

The API starts at **http://localhost:5000**
SQLite database `osrstrader.db` is created automatically on first run.

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

The app opens at **http://localhost:5173**

## Project Structure

```
osrs-trader/
  backend/
    OsrsTrader.Api/
      Program.cs                  # App entry point, DI, middleware
      appsettings.json            # Config (JWT, DB connection string)
      Models/Models.cs            # All domain models (EF entities)
      Data/AppDbContext.cs        # Entity Framework DbContext
      Services/
        PriceService.cs           # Background poller — OSRS Wiki GE API
        BlackScholes.cs           # Options pricing engine
        ItemRegistry.cs           # Curated item list with IDs
        OrderMatchingService.cs   # Auto-fills limit orders, stop losses, option expiry
      Endpoints/
        AuthEndpoints.cs          # POST /api/auth/login|register
        PortfolioEndpoints.cs     # GET|POST /api/portfolio
        TradingEndpoints.cs       # POST /api/trade/buy|sell|short|option
        PriceEndpoints.cs         # GET /api/prices
      Hubs/PriceHub.cs            # SignalR hub for live price push
  frontend/
    src/
      pages/
        LoginPage.tsx             # Auth screen
        SetupPage.tsx             # Choose starting gold
        TradingTerminal.tsx       # Main trading UI
      components/
        layout/Navbar.tsx         # Top nav with P&L summary
        panels/
          MarketPanel.tsx         # Item list with live prices
          TradePanel.tsx          # Spot buy/sell, shorts, limit orders
          OptionsPanel.tsx        # Call/put options with Black-Scholes quote
          PortfolioPanel.tsx      # Holdings, shorts, options, reset
          OrdersPanel.tsx         # Pending orders management
          HistoryPanel.tsx        # Trade log + past sessions
        charts/PriceChart.tsx     # Recharts area chart
      hooks/
        useSignalR.ts             # Live price subscription
        usePortfolio.ts           # Portfolio polling
      lib/
        api.ts                    # Axios API client
        store.ts                  # Zustand global state
        format.ts                 # GP formatting utilities
      types/index.ts              # TypeScript interfaces
```

## API Endpoints

### Auth
| Method | Path | Description |
|--------|------|-------------|
| POST | /api/auth/register | Create account |
| POST | /api/auth/login | Get JWT token |

### Portfolio
| Method | Path | Description |
|--------|------|-------------|
| GET | /api/portfolio | Get active portfolio with positions |
| POST | /api/portfolio/create | Start new session (10M/100M/1000M) |
| POST | /api/portfolio/reset | Archive session, reset portfolio |
| GET | /api/portfolio/history | Past sessions |

### Trading
| Method | Path | Description |
|--------|------|-------------|
| POST | /api/trade/buy | Spot buy |
| POST | /api/trade/sell | Spot sell |
| POST | /api/trade/short/open | Open short position |
| POST | /api/trade/short/close | Close short position |
| POST | /api/trade/option/buy | Buy call or put option |
| GET | /api/trade/option/quote | Get Black-Scholes price quote |
| POST | /api/trade/order | Place limit/stop-loss order |
| DELETE | /api/trade/order/{id} | Cancel order |
| GET | /api/trade/history | Paginated trade log |

### Prices
| Method | Path | Description |
|--------|------|-------------|
| GET | /api/prices | All curated item prices |
| GET | /api/prices/{itemId} | Single item price + volatility |
| GET | /api/prices/{itemId}/history | Price history snapshots |
| GET | /api/items | Full item list |

## How It Works

### Price Data
Prices are fetched from `https://prices.runescape.wiki/api/v1/osrs/latest` every 60 seconds.
Only the curated ~100 items are tracked. Mid price = (high + low) / 2.

### Short Selling
- Requires 150% collateral upfront
- You immediately receive the sale proceeds
- Daily borrow fee: 0.5% of entry value (charged hourly)
- Margin call triggers at 80% loss (position auto-liquidated)
- Profit when price falls: (entry price − exit price) × quantity

### Options
- Priced using Black-Scholes model with live volatility calculated from price history
- Call: right to "buy" at strike. Profitable if price > strike + premium paid
- Put: right to "sell" at strike. Profitable if price < strike − premium paid
- Expiry: 24h, 72h, or 7 days
- Auto-exercised at expiry if in-the-money; otherwise expires worthless

### Limit Orders & Stop Losses
- Limit buy: fills automatically when price drops to or below trigger
- Stop loss: sells automatically when price drops to or below trigger
- Checked every 30 seconds by the background service
- Gold is reserved when a limit buy is placed

## Notes
- All prices and values are in GP (gold pieces)
- 1M = 1,000,000 gp | 100M = 100,000,000 gp | 1000M = 1,000,000,000 gp
- Sessions are open-ended — reset whenever you like
- All trades are archived on reset, not deleted
