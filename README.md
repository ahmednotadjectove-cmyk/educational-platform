# Eng.Ahmed Abmaqsoud 🎓⚡

> Official Course & Academic Resource Management Platform created for **Eng. Ahmed Abmaqsoud**. Features Near-Black & Vivid Orange Design System, Password-Protected Authentication, Admin User Management, Google Drive v3 API Integration, and Zero-Dummy Clean State.

---

## 🎨 Design System & Theme
- **Primary Background**: Near-black (`#090A0F`, `#0E1017`)
- **Accent**: Vivid electric orange (`#FF6B00`, `#FF5722`) with restrained glow effects (`shadow-glow-sm`, `shadow-glow-md`)
- **Secondary**: Charcoal (`#141721`), dark gray (`#282C3A`), white (`#FFFFFF`)
- **Cards & Surfaces**: Rounded (`rounded-2xl`, `rounded-3xl`) with subtle translucent borders (`border-white/10`)
- **Theme**: Light / Dark mode toggle (Dark mode default)
- **Zero Dummy Data**: Clean database ready for real user courses, files, and student accounts.

---

## 🔐 Credentials & Authentication

### Default Admin Account:
- **Username / Login**: `admin` (or `admin@abmaqsoud.com`)
- **Password**: `admin123`
- **Role**: `admin` (Full access to all courses, user creation, password reset, and course deletion)

### Creating Student & Instructor Accounts:
1. Log in with the **Admin** account.
2. In the sidebar, click **User Management**.
3. Click **Add New User**.
4. Enter the user's **Full Name**, **Username**, and set their **Password**.
5. Select their role (**Student** or **Instructor**) and optionally check courses to enroll them in immediately.
6. Only accounts created by the Admin can log into the platform.

---

## 🗑️ Course & Material Management

- **Add Course**: Admin and instructors can create new courses with custom codes, titles, terms, and descriptions.
- **Delete Course**: The Admin can delete any course directly from:
  1. The **Admin Dashboard** active course table.
  2. The **Course Catalog** grid via the red trash icon on each card.
  3. The **Resource Explorer** top toolbar when viewing that course.
- **Cascade Cleanup**: Deleting a course automatically removes all nested folders, files, and enrollments.

---

## 🚀 Running Locally

```bash
cd nexora-academy
npm install
npm run test:native
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.
Log in using:
- **Username**: `admin`
- **Password**: `admin123`
