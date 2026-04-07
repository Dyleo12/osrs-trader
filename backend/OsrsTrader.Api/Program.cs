using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using System.Text;
using OsrsTrader.Api.Data;
using OsrsTrader.Api.Endpoints;
using OsrsTrader.Api.Hubs;
using OsrsTrader.Api.Services;

var builder = WebApplication.CreateBuilder(args);

// Database
builder.Services.AddDbContext<AppDbContext>(opt =>
    opt.UseSqlite(builder.Configuration.GetConnectionString("Default") ?? "Data Source=osrstrader.db"));

// HTTP client for GE API
builder.Services.AddHttpClient("GE", client =>
{
    client.DefaultRequestHeaders.Add("User-Agent", "OSRS-Trader-App/1.0 (localhost dev)");
    client.Timeout = TimeSpan.FromSeconds(15);
});

// Services
builder.Services.AddSingleton<PriceService>();
builder.Services.AddHostedService(sp => sp.GetRequiredService<PriceService>());
builder.Services.AddHostedService<OrderMatchingService>();
builder.Services.AddHostedService<PriceBroadcastService>();

// SignalR
builder.Services.AddSignalR();

// Auth
var jwtKey = builder.Configuration["Jwt:Key"] ?? "osrs-trader-super-secret-key-change-this-in-prod-123!";
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(opt =>
    {
        opt.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer = builder.Configuration["Jwt:Issuer"] ?? "osrs-trader",
            ValidAudience = builder.Configuration["Jwt:Audience"] ?? "osrs-trader",
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey))
        };
        // Support SignalR JWT from query string
        opt.Events = new JwtBearerEvents
        {
            OnMessageReceived = ctx =>
            {
                var token = ctx.Request.Query["access_token"];
                if (!string.IsNullOrEmpty(token) && ctx.HttpContext.Request.Path.StartsWithSegments("/hubs"))
                    ctx.Token = token;
                return Task.CompletedTask;
            }
        };
    });
builder.Services.AddAuthorization();

// CORS for local dev
builder.Services.AddCors(opt => opt.AddPolicy("Dev", p =>
    p.WithOrigins("http://localhost:5173").AllowAnyHeader().AllowAnyMethod().AllowCredentials()));

// Enums
builder.Services.ConfigureHttpJsonOptions(options =>
{
    options.SerializerOptions.Converters.Add(
        new System.Text.Json.Serialization.JsonStringEnumConverter()
    );
});
var app = builder.Build();

// Run migrations on startup
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    db.Database.EnsureCreated();
}

app.UseCors("Dev");
app.UseAuthentication();
app.UseAuthorization();

// Map endpoints
app.MapAuthEndpoints();
app.MapPortfolioEndpoints();
app.MapTradingEndpoints();
app.MapPriceEndpoints();
app.MapHub<PriceHub>("/hubs/prices");

app.Run();
