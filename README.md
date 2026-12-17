# Ashutosh Dubey, data analytics portfolio

Source for [ashud2kone.github.io](https://ashud2kone.github.io/). Plain HTML, CSS and JavaScript, with no build step and no libraries.

| Case study | Tools | Project repo |
|---|---|---|
| [Why one warehouse kept missing its shipping promise](https://ashud2kone.github.io/projects/warehouse-operations.html) | Python, MySQL, Excel | [warehouse-operations-analytics](https://github.com/ashud2kone/warehouse-operations-analytics) |
| [What really drives inflation in India](https://ashud2kone.github.io/projects/india-inflation.html) | Excel | [india-cpi-inflation-analysis](https://github.com/ashud2kone/india-cpi-inflation-analysis) |

## Updating the site

**Add a project**

1. Copy `projects/_template.html`, rename it without the underscore, and fill in the words in capitals.
2. Put any images in `assets/img/`.
3. In `index.html`, copy one `<article class="card">` block and edit its title, text, colour and link.
4. Point the "Next project" link at the bottom of the previous case study to the new one.

**Replace the resume:** upload a new file over `assets/Ashutosh-Dubey-Resume.pdf`, keeping the same name.

**Change colours or fonts:** edit the list at the top of `assets/site.css`.

Chart types and their options are described at the top of `assets/charts.js`.
