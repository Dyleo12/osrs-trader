using Microsoft.EntityFrameworkCore;
using OsrsTrader.Api.Models;

namespace OsrsTrader.Api.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<User> Users => Set<User>();
    public DbSet<Portfolio> Portfolios => Set<Portfolio>();
    public DbSet<Position> Positions => Set<Position>();
    public DbSet<Trade> Trades => Set<Trade>();
    public DbSet<Order> Orders => Set<Order>();
    public DbSet<ShortPosition> ShortPositions => Set<ShortPosition>();
    public DbSet<OptionContract> OptionContracts => Set<OptionContract>();
    public DbSet<ArchivedSession> ArchivedSessions => Set<ArchivedSession>();

    protected override void OnModelCreating(ModelBuilder mb)
    {
        mb.Entity<Portfolio>()
            .HasMany(p => p.Trades)
            .WithOne(t => t.Portfolio)
            .HasForeignKey(t => t.PortfolioId);

        mb.Entity<Portfolio>()
            .HasMany(p => p.Positions)
            .WithOne(p => p.Portfolio)
            .HasForeignKey(p => p.PortfolioId);

        mb.Entity<Portfolio>()
            .HasMany(p => p.Orders)
            .WithOne(o => o.Portfolio)
            .HasForeignKey(o => o.PortfolioId);

        mb.Entity<Portfolio>()
            .HasMany(p => p.Options)
            .WithOne(o => o.Portfolio)
            .HasForeignKey(o => o.PortfolioId);

        mb.Entity<Portfolio>()
            .HasMany(p => p.Shorts)
            .WithOne(s => s.Portfolio)
            .HasForeignKey(s => s.PortfolioId);
    }
}
