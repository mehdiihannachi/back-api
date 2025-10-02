const { saveErrors } = require("../../utils/saveErrors");
const { updateReport } = require("./cronUtils");

const disconnectUsers = async () => {
  let fullReport = "";

  try {
    fullReport = updateReport(fullReport, "Cron lancé");
    const users = await strapi.entityService.findMany(
      "plugin::users-permissions.user",
      {
        fields: ["id", "connected"],
      }
    );
    const connectedUsers = users.filter((user) => user.connected === true);
    fullReport = updateReport(
      fullReport,
      `users connectés: ${connectedUsers.length}`
    );
    for (let i = 0; i < connectedUsers.length; i++) {
      await strapi.entityService.update(
        "plugin::users-permissions.user",
        users[i].id,
        {
          data: { connected: false },
        }
      );
    }
    return fullReport;
  } catch (error) {
    await saveErrors({ error: error, name: "disconnectUsers" });
    throw { error: error, fullReport: fullReport };
  }
};

module.exports = disconnectUsers;
