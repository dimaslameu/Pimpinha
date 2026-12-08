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

builder.Services.AddSignalR(options =>
{
    options.MaximumReceiveMessageSize = 1024 * 1024; // 1 MB para suportar avatares em DataURL
});
builder.Services.AddSingleton<TemplateRepository>();
builder.Services.AddSingleton<RoomStateService>();
builder.Services.AddSingleton<GameLoopService>();
builder.Services.AddHostedService(sp => sp.GetRequiredService<GameLoopService>());

var app = builder.Build();

app.UseCors();

var uploadsDir = Path.Combine(app.Environment.ContentRootPath, "wwwroot", "uploads");
Directory.CreateDirectory(uploadsDir);
app.UseStaticFiles();

app.MapGet("/health", () => Results.Ok(new { status = "ok" }));

app.MapGet("/api/templates", (TemplateRepository repo) =>
    Results.Ok(repo.GetAll()));

app.MapPost("/api/templates", (JogoPronto template, TemplateRepository repo) =>
{
    var created = repo.Add(template);
    return Results.Created($"/api/templates/{created.Id}", created);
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
