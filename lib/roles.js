export const roleLabels = {
  mechanic: "Mechanik",
  advisor: "Doradca serwisowy",
  admin: "Administrator",
};
export const isRole = (role) =>
  typeof role === "string" && Object.hasOwn(roleLabels, role);
export const mayAdvise = (role) => role === "advisor" || role === "admin";
export const mayManageStaff = (role) => role === "admin";
