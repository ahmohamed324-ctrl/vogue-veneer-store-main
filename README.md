# Vogue Veneer Store - ASP.NET Core Backend

This project is a complete conversion of the original Node.js/TypeScript backend to an ASP.NET Core Web API using .NET 8.

## Architecture
The project follows Clean Architecture principles with the following layers:
- **Controllers**: Handle RESTful endpoints and HTTP requests.
- **Services**: Contain business logic and coordinate between repositories.
- **Interfaces**: Define contracts for services and repositories for Dependency Injection.
- **Repositories**: Handle data access using Entity Framework Core.
- **DTOs (Data Transfer Objects)**: Define the structure of data sent/received by the API.
- **Models**: Represent the database schema.
- **Data**: Contains `ApplicationDbContext` and database initialization logic.
- **Middleware**: Includes global error handling.

## Features
- **JWT Authentication**: Secure login and registration with role-based authorization (Admin/Customer).
- **Product Management**: Full CRUD operations for products (Admin only for modifications).
- **Order Management**: Checkout and order history.
- **Global Error Handling**: Consistent error response structure.
- **Swagger Documentation**: Interactive API documentation at `/swagger`.
- **CORS Configuration**: Pre-configured to allow connections from the React frontend.

## Setup Instructions

### Prerequisites
- [.NET 8 SDK](https://dotnet.microsoft.com/download/dotnet/8.0)
- [SQL Server](https://www.microsoft.com/en-us/sql-server/sql-server-downloads) (or LocalDB which comes with Visual Studio)

### 1. Database Configuration
The connection string is located in `appsettings.json`. By default, it uses LocalDB:
```json
"DefaultConnection": "Server=(localdb)\\mssqllocaldb;Database=VogueVeneerStore;Trusted_Connection=True;MultipleActiveResultSets=true"
```

### 2. Migration and Database Update
Run the following commands in the terminal (inside the `VogueVeneerStore.Backend` directory):

```bash
# Add initial migration
dotnet ef migrations add InitialCreate

# Update database
dotnet ef database update
```

### 3. Run the Project
```bash
dotnet run
```
The API will be available at `https://localhost:5001` or `http://localhost:5000`.

## Frontend Integration
The React frontend has been updated to use a mock Supabase client in `src/integrations/supabase/client.ts`. This client redirects all calls to the .NET API, allowing the frontend to remain largely unchanged.

- **API Base URL**: `http://localhost:5000/api` (configured in `src/lib/apiClient.ts`)

## Project Structure
```
VogueVeneerStore.Backend/
├── Controllers/         # Auth, Products, Orders
├── Services/            # Business Logic, JWT, Email
├── Interfaces/          # Service and Repository Contracts
├── Repositories/        # EF Core Data Access
├── DTOs/               # Data Transfer Objects
├── Models/              # Entity Models
├── Data/               # DbContext, Seeding
├── Middleware/         # Error Handling
├── Program.cs          # App configuration
└── appsettings.json    # Configuration settings
```
