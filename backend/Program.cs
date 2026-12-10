using Microsoft.EntityFrameworkCore;
using QuizBackend.Data;
using QuizBackend.Hubs;
using QuizBackend.Models;
using QuizBackend.Services;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
    {
        policy.SetIsOriginAllowed(_ => true)
              .AllowAnyHeader()
              .AllowAnyMethod()
              .AllowCredentials();
    });
});

var connectionString = builder.Configuration.GetConnectionString("DefaultConnection")
    ?? "Server=localhost;Port=3306;Database=quiz_db;User=root;Password=root;";

builder.Services.AddDbContext<QuizDbContext>(options =>
    options.UseMySql(connectionString, new MariaDbServerVersion(new Version(10, 11, 0))));

builder.Services.AddSignalR(options =>
{
    options.MaximumReceiveMessageSize = 1024 * 1024; // 1 MB para suportar avatares em DataURL
});
builder.Services.AddScoped<TemplateRepository>();
builder.Services.AddSingleton<RoomStateService>();
builder.Services.AddSingleton<GameLoopService>();
builder.Services.AddHostedService(sp => sp.GetRequiredService<GameLoopService>());

var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    var logger = scope.ServiceProvider.GetRequiredService<ILogger<Program>>();
    try
    {
        var db = scope.ServiceProvider.GetRequiredService<QuizDbContext>();
        await db.Database.MigrateAsync();

        var repo = scope.ServiceProvider.GetRequiredService<TemplateRepository>();
        await repo.SeedIfEmptyAsync();
    }
    catch (Exception ex)
    {
        logger.LogWarning(ex, "Não foi possível conectar/migrar o MariaDB na inicialização.");
    }
}

app.UseCors();

var uploadsDir = Path.Combine(app.Environment.ContentRootPath, "wwwroot", "uploads");
Directory.CreateDirectory(uploadsDir);
app.UseStaticFiles();

app.MapGet("/health", () => Results.Ok(new { status = "ok" }));

app.MapGet("/api/config", (IConfiguration config) =>
    Results.Ok(new { sandbox = config.GetValue<bool>("Sandbox") }));

app.MapGet("/api/templates", async (TemplateRepository repo) =>
    Results.Ok(await repo.GetAllAsync()));

app.MapPost("/api/templates", async (JogoPronto template, TemplateRepository repo) =>
{
    var created = await repo.AddAsync(template);
    return Results.Created($"/api/templates/{created.Id}", created);
});

app.MapPut("/api/templates/{id}", async (string id, JogoPronto template, TemplateRepository repo) =>
{
    var updated = await repo.UpdateAsync(id, template);
    return updated is null ? Results.NotFound() : Results.Ok(updated);
});

app.MapPost("/api/media/upload", async (IFormFile file, HttpRequest request) =>
{
    if (file == null || file.Length == 0)
        return Results.BadRequest(new { error = "Arquivo inválido." });

    var ext = Path.GetExtension(file.FileName);
    var fileName = $"{Guid.NewGuid():N}{ext}";
    var filePath = Path.Combine(uploadsDir, fileName);

    await using var stream = File.Create(filePath);
    await file.CopyToAsync(stream);

    var url = $"{request.Scheme}://{request.Host}/uploads/{fileName}";
    return Results.Ok(new { imagemUrl = url });
}).DisableAntiforgery();

app.MapHub<QuizHub>("/quizHub");

app.Run();
