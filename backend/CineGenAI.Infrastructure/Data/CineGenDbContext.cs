using CineGenAI.Core.Models;
using Microsoft.EntityFrameworkCore;

namespace CineGenAI.Infrastructure.Data;

public class CineGenDbContext : DbContext
{
    public CineGenDbContext(DbContextOptions<CineGenDbContext> options) : base(options) { }

    public DbSet<User>             Users             => Set<User>();
    public DbSet<Role>             Roles             => Set<Role>();
    public DbSet<Movie>            Movies            => Set<Movie>();
    public DbSet<Scene>            Scenes            => Set<Scene>();
    public DbSet<Character>        Characters        => Set<Character>();
    public DbSet<Screenplay>       Screenplays       => Set<Screenplay>();
    public DbSet<RenderJob>        RenderJobs        => Set<RenderJob>();
    public DbSet<Subscription>     Subscriptions     => Set<Subscription>();
    public DbSet<SubscriptionPlan> SubscriptionPlans => Set<SubscriptionPlan>();

    protected override void OnModelCreating(ModelBuilder mb)
    {
        mb.Entity<User>(e =>
        {
            e.HasKey(u => u.Id);
            e.HasIndex(u => u.Email).IsUnique();
            e.HasIndex(u => u.Username).IsUnique();
            e.HasOne(u => u.Role).WithMany().HasForeignKey(u => u.RoleId);
            e.Property(u => u.Email).HasMaxLength(256).IsRequired();
            e.Property(u => u.FullName).HasMaxLength(200).IsRequired();
        });

        mb.Entity<Role>(e =>
        {
            e.HasKey(r => r.Id);
            e.Property(r => r.Name).HasMaxLength(50).IsRequired();
        });

        mb.Entity<Movie>(e =>
        {
            e.HasKey(m => m.Id);
            e.HasOne(m => m.User).WithMany(u => u.Movies).HasForeignKey(m => m.UserId).OnDelete(DeleteBehavior.Cascade);
            e.HasIndex(m => m.UserId);
            e.HasIndex(m => m.Status);
            e.Property(m => m.Title).HasMaxLength(500).IsRequired();
            e.Property(m => m.Status).HasMaxLength(50).HasDefaultValue("draft");
        });

        mb.Entity<Scene>(e =>
        {
            e.HasKey(s => s.Id);
            e.HasOne(s => s.Movie).WithMany(m => m.Scenes).HasForeignKey(s => s.MovieId).OnDelete(DeleteBehavior.Cascade);
            e.HasIndex(s => s.MovieId);
        });

        mb.Entity<Character>(e =>
        {
            e.HasKey(c => c.Id);
            e.HasOne(c => c.Movie).WithMany(m => m.Characters).HasForeignKey(c => c.MovieId).OnDelete(DeleteBehavior.Cascade);
        });

        mb.Entity<Screenplay>(e =>
        {
            e.HasKey(s => s.Id);
            e.HasOne(s => s.Movie).WithMany(m => m.Screenplays).HasForeignKey(s => s.MovieId).OnDelete(DeleteBehavior.Cascade);
        });

        mb.Entity<RenderJob>(e =>
        {
            e.HasKey(r => r.Id);
            e.HasOne(r => r.Movie).WithMany(m => m.RenderJobs).HasForeignKey(r => r.MovieId).OnDelete(DeleteBehavior.Cascade);
            e.HasIndex(r => r.Status);
        });

        mb.Entity<Subscription>(e =>
        {
            e.HasKey(s => s.Id);
            e.HasOne(s => s.User).WithMany(u => u.Subscriptions).HasForeignKey(s => s.UserId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(s => s.Plan).WithMany().HasForeignKey(s => s.PlanId);
        });

        mb.Entity<SubscriptionPlan>(e =>
        {
            e.HasKey(p => p.Id);
            e.Property(p => p.PriceMonthlyUSD).HasColumnType("decimal(10,2)");
            e.Property(p => p.PriceYearlyUSD).HasColumnType("decimal(10,2)");
        });
    }
}
