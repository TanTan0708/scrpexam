// Only these Google accounts can get in (all lowercase)
export const WHITELIST = [
  "ehrenbalina@gmail.com",
  "ancognicolemariee@gmail.com",
  "paladinnash96@gmail.com",
  "arwenjover17@gmail.com",
  "janelleroxanne4@gmail.com",
  "lynessasamelsimbajon@gmail.com",
  "romorill2003@gmail.com",
  "ethanjeffmernilo@gmail.com",
  "southcotabato.review@gmail.com",
  "lenniecabantac@gmail.com",
  "khryssdaleryve.lumaday@gmail.com"
];

export const ADMIN_EMAIL = "admin123@scrpexam.com";

export function isAllowed(email) {
  return !!email && WHITELIST.includes(email.toLowerCase());
}
