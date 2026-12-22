# PathoLens

PathoLens is a digital pathology training workspace. Create demo patient cases, link whole-slide images to them, and explore the slides in a browser.

## Screenshots

The screenshots show the slide viewer, an expanded test case, and the sign-in page.

### Whole-slide viewer

![PathoLens slide viewer with the full slide, a zoom navigator, and the slide information panel](docs/screenshots/slide-viewer.png)

### Patient cases

![An expanded demo case with a linked slide thumbnail and an Open Slide button](docs/screenshots/patient-cases.png)

### Sign-in

![PathoLens sign-in page with username and password fields alongside a tissue illustration](docs/screenshots/sign-in.png)

## What you can do

- Create, edit, search, and browse patient cases.
- Upload a slide or import one from a path accessible to the backend.
- Zoom and pan across a whole slide in OpenSeadragon. Use the navigator to see which part of the slide is on screen.
- See slide thumbnails, dimensions, and image format.

## How it works

The Angular app loads case records and slide details from an ASP.NET Web API. OpenSlide reads the source image, and the API returns small JPEG tiles for the area and zoom level selected in OpenSeadragon. SQL Server LocalDB stores the case and slide records. The backend reads the slide files from disk.

| Path | What it contains |
| --- | --- |
| [Angular frontend](frontend/patholens-ui/) | Sign-in, case list, slide viewer, and slide import |
| [ASP.NET solution](backend/PathoLens/PathoLens.sln) | API, authentication, and data projects |
| [Database migrations](backend/PathoLens/PathoLens.Data/Migrations/) | Entity Framework 6 database schema changes |

## Run locally

### 1. Set up the backend

1. On Windows, install Visual Studio with the **ASP.NET and web development** workload, the **.NET Framework 4.8.1** targeting pack, and **SQL Server Express LocalDB**.
2. Open [PathoLens.sln](backend/PathoLens/PathoLens.sln). Restore NuGet packages and select **PathoLens** as the startup project.
3. Download the [OpenSlide Windows binaries](https://openslide.org/download/). Use the version that matches the IIS Express process architecture. Put the DLLs from the download's `bin` directory in `backend/PathoLens/native/openslide/`. The backend build copies them to its output folder.
4. Create `backend/PathoLens/PathoLens/Web.Secrets.config` with the following settings. Use your own long random signing key and a local folder the backend can write to.

   ```xml
   <appSettings>
     <add key="JwtSecret" value="REPLACE_WITH_YOUR_OWN_LONG_RANDOM_SIGNING_KEY" />
     <add key="SlideStoragePath" value="C:\PathoLens\slides" />
   </appSettings>
   ```

5. In Visual Studio, open the **Package Manager Console**, select **PathoLens.Data** as the default project, and run the migrations using the `PathoLensDb` connection string from the startup project.

   ```powershell
   Update-Database -ProjectName PathoLens.Data -StartUpProjectName PathoLens -ConnectionStringName PathoLensDb
   ```

6. Start the backend with **IIS Express**. The frontend expects `https://localhost:44363`. If your port is different, set `API_CONFIG.baseUrl` in [app.config.ts](frontend/patholens-ui/src/app/core/config/app.config.ts). Accept the local development certificate when Visual Studio prompts you to trust it.

### 2. Start the frontend

Use Node.js **24.15 or later in the 24.x series** and npm. Run these commands from the repository root.

```powershell
cd frontend/patholens-ui
npm ci
npm start
```

Open [http://localhost:4200](http://localhost:4200). For build and test commands, see the [frontend README](frontend/patholens-ui/README.md).

### 3. Try a demo case

Create a local account by sending a JSON body with `username` and `password` to `POST https://localhost:44363/api/auth/register`. Then sign in, create a fictional patient in **Cases**, import or upload a sample slide, and select **Open Slide**.

Use fictional patient details and slide images you have permission to share.

## License

The original PathoLens code is available under the [MIT License](LICENSE). See [Third-Party Notices](THIRD_PARTY_NOTICES.md) for the licenses that apply to included files and dependencies.
