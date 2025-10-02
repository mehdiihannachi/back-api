const moment = require("moment");
const { updateReport } = require("./cronUtils");
const _ = require("lodash");

const createMonthlyPlan = async () => {
  let fullReport = "";
  try {
    fullReport = updateReport(fullReport, "Cron lancé");

    const today = moment();
    const currentYear = today.year();

    const currentMonth = today.month();

    const companies = await strapi.entityService.findMany(
      "api::societe.societe",
      {
        populate: {
          plans: true,
          organisation: true,
        },
      }
    );
    fullReport = updateReport(
      fullReport,
      `Sociétés trouvées: ${companies.length}`
    );
    for (const company of companies) {
      const sortedPlans = _.sortBy(company?.plans, function (p) {
        return moment(p?.date).toDate().getTime();
      }).slice(company?.plans?.length - 2);

      const lastPlan = sortedPlans[sortedPlans?.length - 1];
      const date = moment(lastPlan?.date);
      const year = date.year();
      const month = date.month();

      if (
        !lastPlan ||
        year < currentYear ||
        (month < currentMonth && year === currentYear)
      )
        await strapi.entityService.create("api::plan.plan", {
          data: {
            societe: company?.id,
            monthlyPlan: company?.monthlyPlan || 0,
            monthlyQuota: company?.monthlyQuota || 0,
            consumption_0: 0,
            date: moment().format("YYYY-MM-01"),
            name: `${moment().format("MMMM")} - ${company?.name} - ${
              company.organisation?.name
            }`,
            organisation: company.organisation.id,
          },
        });

      fullReport = updateReport(
        fullReport,
        `plan créé pour ${company?.name} - ${company.organisation?.name}`
      );
    }
    fullReport = updateReport(fullReport, "Cron exécuté avec success");
    return fullReport;
  } catch (error) {
    throw { error: error, fullReport: fullReport };
  }
};

module.exports = createMonthlyPlan;
