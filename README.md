# NEF School Information System (Frontend Prototype)

A single-page web portal prototype for running community schools: **school records, teacher profiles, student registries, enrolment, attendance and end-of-year promotion**, with separate views for **administrators** and **teachers**.

**Live demo:** https://saneedkhani.github.io/website/

> This is a **frontend-only prototype**. Every record is **sample data** generated in `js/mockData.js` and saved in your browser's `localStorage`. There is no server or real database, and no real student or teacher data.

## Features

### Accounts and roles
- Login and sign-up screens
- Two roles, each with its own navigation and dashboard: **Admin** and **Teacher**
- The session is kept in `localStorage`, so it survives a page reload

### Admin
- **Dashboard** with total schools, teachers and students, plus bar charts
- **Schools**: add and edit schools, with region, district, tehsil, union council, address, head teacher and building
- **Teachers**: add and edit teacher profiles
- **Students**: the full student registry
- **Enrol** new students
- **Profile** page

### Teacher
- **Dashboard** for their own classes
- **Students**: their students' records
- **Enrol** students
- **Attendance**: daily attendance marking
- **Promotion**: record results and promote students to the next grade
- **Profile** page

### Student registry tools
- Search, sorting and pagination
- **Advanced filters** by school, teacher, grade, gender, disability, result, enrolment status, admission and graduation year, age range, and orphan and refugee status
- **CSV export** of the filtered student list

## Tech stack

- **HTML, CSS and vanilla JavaScript**, with no framework and no build step
- Hash-based client-side router (`#login`, `#admin-dashboard`, `#teacher-attendance`, …)
- [Lucide](https://lucide.dev) icons
- `localStorage` as a mock database
- Hosted on **GitHub Pages**

## Run it locally

```bash
git clone https://github.com/saneedkhani/website.git
cd website
python -m http.server 8000
```

Open http://localhost:8000. To log in, use one of the sample accounts in `DEFAULT_USERS` in `js/mockData.js`, or create one on the sign-up page.

**Reset the demo data:** clear the site's `localStorage` (DevTools → Application → Local Storage), then reload.

## Project structure

```
website/
├── index.html        # app shell and SEO meta tags
├── css/styles.css    # all styling
└── js/
    ├── mockData.js   # sample schools, buildings, classes, teachers, guardians, students, attendance and users
    ├── app.js        # router, authentication, views, state, filters, exports
    └── lucide.min.js # icon library
```

## Next steps for a production version

- A backend API and database in place of `localStorage`
- Server-side authentication with hashed passwords and role-based permissions
- Data validation, audit logs and backups

## Author

**Saneed Ullah**, Data Science, FAST-NUCES Islamabad · [GitHub](https://github.com/saneedkhani) · [LinkedIn](https://www.linkedin.com/in/saneed-ullah-7596352a4)
