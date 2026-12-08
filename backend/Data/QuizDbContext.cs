using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;
using QuizBackend.Models;

namespace QuizBackend.Data;

public class QuizDbContext : DbContext
{
    public QuizDbContext(DbContextOptions<QuizDbContext> options) : base(options)
    {
    }

    public DbSet<JogoPronto> JogosProntos => Set<JogoPronto>();
    public DbSet<Rodada> Rodadas => Set<Rodada>();
    public DbSet<Pergunta> Perguntas => Set<Pergunta>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<JogoPronto>(entity =>
        {
            entity.ToTable("JogosProntos");
            entity.HasKey(e => e.Id);
            entity.HasMany(e => e.Rodadas)
                  .WithOne()
                  .HasForeignKey(r => r.JogoProntoId)
                  .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<Rodada>(entity =>
        {
            entity.ToTable("Rodadas");
            entity.HasKey(e => e.Id);
            entity.HasMany(e => e.Perguntas)
                  .WithOne()
                  .HasForeignKey(p => p.RodadaId)
                  .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<Pergunta>(entity =>
        {
            entity.ToTable("Perguntas");
            entity.HasKey(e => e.Id);
            entity.OwnsMany(p => p.Alternativas, alt =>
            {
                alt.ToTable("Alternativas");
                alt.WithOwner().HasForeignKey("PerguntaId");
                alt.Property<int>("Id");
                alt.HasKey("Id");
            });
        });
    }
}

public class QuizDbContextFactory : IDesignTimeDbContextFactory<QuizDbContext>
{
    public QuizDbContext CreateDbContext(string[] args)
    {
        var configuration = new ConfigurationBuilder()
            .SetBasePath(Directory.GetCurrentDirectory())
            .AddJsonFile("appsettings.json", optional: true)
            .Build();

        var connectionString = configuration.GetConnectionString("DefaultConnection")
            ?? "Server=localhost;Port=3306;Database=quiz_db;User=root;Password=root;";

        var optionsBuilder = new DbContextOptionsBuilder<QuizDbContext>();
        optionsBuilder.UseMySql(connectionString, new MariaDbServerVersion(new Version(10, 11, 0)));

        return new QuizDbContext(optionsBuilder.Options);
    }
}
