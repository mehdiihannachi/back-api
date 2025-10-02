const moment = require("moment");
moment.locale("fr");
const updateReport = (report, newLine) => {
  if (newLine === "BIG_SEPARATION") {
    return (
      report +
      `\n ===================================================================== \n ===================================================================== \n =====================================================================`
    );
  }
  return (
    report + "\n" + `${moment().format("YYYY-MM-DD HH:mm:ss")} - ${newLine}`
  );
};

const cronExecution = async (mainCron, cronName) => {
  const createdCron = await strapi.entityService.create(
    "api::cron-task.cron-task",
    {
      data: {
        name: `${cronName} ${moment().format("LLLL")}`,
      },
    }
  );
  try {
    const result = await mainCron();

    await strapi.entityService.update(
      "api::cron-task.cron-task",
      createdCron.id,
      {
        data: {
          fullDetails: result,
          success: true,
        },
      }
    );
  } catch (customError) {
    await strapi.entityService.update(
      "api::cron-task.cron-task",
      createdCron.id,
      {
        data: {
          fullDetails: customError.fullReport,
          success: false,
          error: customError.error.toString(),
        },
      }
    );
  }
};

module.exports = { cronExecution, updateReport };
