# Third-Party Notices

The [PathoLens MIT license](LICENSE) applies to original PathoLens code. Third-party files and separately installed packages are subject to their own license terms.

## Files included in this repository

| Component | Location | License |
| --- | --- | --- |
| Bootstrap 5.2.3 | Backend `Content/` and `Scripts/` | [MIT](https://github.com/twbs/bootstrap/blob/v5.2.3/LICENSE) |
| Popper 2.x | Included in the backend Bootstrap JavaScript bundle | [MIT](https://www.npmjs.com/package/@popperjs/core) |
| jQuery 3.7.0 | Backend `Scripts/` | [MIT](https://github.com/jquery/jquery/blob/3.7.0/LICENSE.txt) |
| Modernizr 2.8.3 | Backend `Scripts/modernizr-2.8.3.js` | [MIT](https://modernizr.com/license/), as offered in the shipped file |
| Microsoft ASP.NET Web API HelpPage 5.2.9 | [Backend `Areas/HelpPage/`](backend/PathoLens/PathoLens/Areas/HelpPage/) | [Microsoft .NET Library package terms](https://www.nuget.org/packages/Microsoft.AspNet.WebApi.HelpPage/5.2.9/License) |

The HelpPage files were generated from the Microsoft NuGet package. Check the applicable source redistribution permissions before including those files in a public release.

### MIT notice for the included scripts and styles

- Bootstrap. Copyright (c) 2011–2022 Twitter, Inc. Copyright 2011–2022 The Bootstrap Authors.
- Popper. Copyright (c) 2019 Federico Zivolo.
- jQuery. Copyright OpenJS Foundation and other contributors, https://openjsf.org/.
- Modernizr. Copyright (c) Faruk Ates, Paul Irish, Alex Sexton.

```text
Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Packages installed separately

The [npm lockfile](frontend/patholens-ui/package-lock.json) and the NuGet manifests for the [API](backend/PathoLens/PathoLens/packages.config), [authentication](backend/PathoLens/PathoLens.Auth/packages.config), and [data](backend/PathoLens/PathoLens.Data/packages.config) list the versions used by PathoLens. Package distributions carry their own license and notice files.

| Component | License |
| --- | --- |
| Angular, Angular CLI, and Angular build tools | [MIT](https://github.com/angular/angular/blob/main/LICENSE) |
| OpenSeadragon 6.1.1 | [BSD-3-Clause](https://openseadragon.github.io/license/) |
| RxJS | [Apache-2.0](https://www.npmjs.com/package/rxjs) |
| tslib | [0BSD](https://github.com/microsoft/tslib/blob/main/LICENSE.txt) |
| TypeScript | [Apache-2.0](https://github.com/microsoft/TypeScript/blob/main/LICENSE.txt) |
| OpenSlideSharp 1.1.2 | [MIT](https://github.com/IOL0ol1/OpenSlideSharp) |
| Entity Framework 6.5.2 | [MIT](https://www.nuget.org/packages/EntityFramework/6.5.2/License) |
| Newtonsoft.Json 13.0.3 | [MIT](https://www.nuget.org/packages/Newtonsoft.Json/13.0.3/License) |
| Microsoft OWIN 4.2.3 packages | [Apache-2.0](https://www.nuget.org/packages/Microsoft.Owin/4.2.3/License) |
| Microsoft ASP.NET MVC and Web API packages | See the license for each NuGet package. For example, [Web API Core 5.2.9](https://www.nuget.org/packages/Microsoft.AspNet.WebApi.Core/5.2.9/License) uses Microsoft .NET Library terms. |

The separately installed native [OpenSlide library](https://openslide.org/license/) uses LGPL-2.1-only. OpenSlide's Windows builds also contain libraries with their own terms. Follow the [OpenSlide Windows redistribution instructions](https://openslide.org/docs/windows/#licensing) if you distribute those binaries.

If you distribute a compiled build, preserve the notices for the dependencies included in that build.
