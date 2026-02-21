using Microsoft.EntityFrameworkCore;
using BattleTanks_Backend.Models;

namespace BattleTanks_Backend.Data;

/// <summary>
/// Contexto de base de datos para Battle Tanks
/// </summary>
public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
    {
    }

    // DbSets - Representan las tablas en la base de datos
    public DbSet<Player> Players { get; set; }
    public DbSet<GameSession> GameSessions { get; set; }
    public DbSet<Score> Scores { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // Configuración de la entidad Player
        modelBuilder.Entity<Player>(entity =>
        {
            entity.HasKey(p => p.Id);
            
            entity.Property(p => p.Username)
                .IsRequired()
                .HasMaxLength(50);
            
            entity.HasIndex(p => p.Username)
                .IsUnique();
            
            entity.Property(p => p.Email)
                .IsRequired()
                .HasMaxLength(100);
            
            entity.HasIndex(p => p.Email)
                .IsUnique();
            
            entity.Property(p => p.PasswordHash)
                .IsRequired();
            
            entity.Property(p => p.CreatedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP");

            // Índice para optimizar consultas de ranking por puntuación
            entity.HasIndex(p => p.TotalScore);
        });

        // Configuración de la entidad GameSession
        modelBuilder.Entity<GameSession>(entity =>
        {
            entity.HasKey(g => g.Id);
            
            entity.Property(g => g.Name)
                .IsRequired()
                .HasMaxLength(100);
            
            entity.Property(g => g.MapName)
                .HasMaxLength(50);
            
            entity.Property(g => g.Status)
                .HasConversion<string>();
            
            entity.Property(g => g.CreatedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP");
            
            // Índice para optimizar consultas por estado (Waiting, InProgress)
            entity.HasIndex(g => g.Status);

            // Relación muchos a muchos con Player
            entity.HasMany(g => g.Players)
                .WithMany(p => p.GameSessions)
                .UsingEntity(j => j.ToTable("GameSessionPlayers"));
        });

        // Configuración de la entidad Score
        modelBuilder.Entity<Score>(entity =>
        {
            entity.HasKey(s => s.Id);
            
            entity.Property(s => s.RecordedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP");
            
            // Relación con Player
            entity.HasOne(s => s.Player)
                .WithMany(p => p.Scores)
                .HasForeignKey(s => s.PlayerId)
                .OnDelete(DeleteBehavior.Cascade);
            
            // Relación con GameSession
            entity.HasOne(s => s.GameSession)
                .WithMany(g => g.Scores)
                .HasForeignKey(s => s.GameSessionId)
                .OnDelete(DeleteBehavior.Cascade);
            
            // Índice compuesto para búsquedas rápidas
            entity.HasIndex(s => new { s.PlayerId, s.GameSessionId });
        });
    }
}
