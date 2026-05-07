// Run in browser DevTools Console on your app origin to clear old local demo data.
(() => {
  const keys = [
    "miu_structure_faculties_v1",
    "miu_courses_v1",
    "miu_students_v1",
    "miu_lecturers_v1",
    "miu_group_assignments_v1",
    "miu_lecturer_assignments_v1",
    "miu_course_registrations_v1",
    "miu_results_v1",
    "studentProfile",
    "lecturerProfile",
    "adminSession",
    "studentRegisteredCourses",
    "studentRegistrationMeta",
  ];

  keys.forEach((k) => localStorage.removeItem(k));
  console.log("Old SRMS localStorage data cleared.");
})();
