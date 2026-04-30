const fs = require("fs");

const data = JSON.parse(fs.readFileSync("./migration-data.json", "utf8"));

console.log("users in migration-data.json:", Array.isArray(data.users) ? data.users.length : 0);

if (Array.isArray(data.users)) {
  data.users.slice(0, 10).forEach((u, i) => {
    console.log(i + 1, {
      userID: u.userID,
      username: u.username,
      name: u.name
    });
  });
}