FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src
COPY ["VogueVeneerStore.Backend/VogueVeneerStore.Backend.csproj", "VogueVeneerStore.Backend/"]
RUN dotnet restore "VogueVeneerStore.Backend/VogueVeneerStore.Backend.csproj"
COPY . .
WORKDIR "/src/VogueVeneerStore.Backend"
RUN dotnet publish "VogueVeneerStore.Backend.csproj" -c Release -o /app/publish /p:UseAppHost=false

FROM mcr.microsoft.com/dotnet/aspnet:8.0
WORKDIR /app
COPY --from=build /app/publish ./
ENV ASPNETCORE_URLS=http://+:80
EXPOSE 80
ENTRYPOINT ["dotnet", "VogueVeneerStore.Backend.dll"]
