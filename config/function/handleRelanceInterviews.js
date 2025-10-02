const { getOrganisationEmailingData } = require("../../utils/getEmailsData");
const moment = require("moment");
const { sendMails } = require("../../utils/utils");
const { updateReport } = require("./cronUtils");

const handleInterviewRelance = async () => {
  let fullReport = "";
  try {
    fullReport = updateReport(fullReport, "Cron lancé");
    const organisations = await strapi.entityService.findMany(
      "api::organisation.organisation",
      {
        fields: ["id", "name"],
        populate: {
          views: {
            fields: ["id", "url"],
            populate: {
              type: {
                fields: ["name"],
              },
            },
          },
        },
      }
    );
    fullReport = updateReport(
      fullReport,
      `organisations trouvées: ${organisations.length}`
    );

    for (let j = 0; j < organisations.length; j++) {
      const organisation = organisations[j];

      fullReport = updateReport(
        fullReport,
        `Traitement de l'organisation: #${organisation.id} ${organisation.name}`
      );

      const { fullOrgaUrl, organisationLogo, organisationName } =
        await getOrganisationEmailingData(organisation.id);

      fullReport = updateReport(
        fullReport,
        `Détails emails générés: ${fullOrgaUrl}, ${organisationLogo}, ${organisationName}`
      );

      const ticketRoute = organisation?.views?.filter(
        (view) => view?.type?.name === "Tickets"
      )[0]?.url;
      fullReport = updateReport(fullReport, `Route tickets: ${ticketRoute}`);

      const interviews = await strapi.entityService.findMany(
        "api::interview.interview",
        {
          filters: {
            responded: { $ne: true },
            organisation: { id: { $eq: organisation.id } },
          },
          fields: ["*"],
          populate: {
            user: {
              fields: ["id", "email"],
            },

            model: {
              fields: ["*"],
            },
            ticket: {
              fields: ["id", "name"],
            },
          },
        }
      );
      fullReport = updateReport(
        fullReport,
        `sondages trouvées: ${interviews.length}`
      );
      for (let i = 0; i < interviews.length; i++) {
        const interview = interviews[i];

        let variables = {
          // Up logo
          organisationLogo: organisationLogo,
          showUpLogo: "no",
          societyLogo: "",

          // Email title
          emailTitle: "Connectez vous sur Agilix pour répondre au sondage",

          // Email Subtitle
          showEmailSubtitle: "no",
          emailSubTitle: "",

          // Email Content
          showEmailContent: "ok",
          emailContent: `Sondage <span style="text-decoration:underline;font-weight:600">${interview.model.name}</span> du ticket <span style="text-decoration:underline;font-weight:600">#${interview.ticket.id} ${interview.ticket.name}</span> est en attente de réponse`,

          // Email message
          showMessage: "no",
          messageContent: "",

          // Email user
          showUser: "",
          role: "",
          fullName: "",
          avatar: "",

          // main button
          showMainButtons: "ok",
          buttonText: "Voir le sondage",
          showButtonIcon: "ok",
          buttonIcon:
            "https://link.agilix.io/img2/03ipn/52007ff1-be48-479e-9fc3-22380905a71f/content",
          link: `${fullOrgaUrl}${ticketRoute}/${interview.ticket.id}`,

          // Intervention buttons
          showInterventionButtons: "no",

          // Second link
          link2: fullOrgaUrl,

          // email Sender Name
          senderName: `AGILIX.IO - ${organisationName}`,

          // email Subject
          emailSubject: "",
        };
        if (
          moment(interview.createdAt)
            .add(interview.relance3Hours, "hours")
            .isSame(moment(), "day")
        ) {
          variables.emailSubject = `ACTION REQUISE [DERNIÈRE RELANCE] : Vous avez un sondage en attente de votre réponse`;
          await sendMails([interview.user.email], variables, 6242180);
          fullReport = updateReport(
            fullReport,
            `Email envoyé: ${interview.user.email}, Sujet: ${variables.emailSubject}`
          );
        } else if (
          moment(interview.createdAt)
            .add(interview.relance2Hours, "hours")
            .isSame(moment(), "day")
        ) {
          variables.emailSubject = `ACTION REQUISE [RELANCE 2] : Vous avez un sondage en attente de votre réponse`;
          await sendMails([interview.user.email], variables, 6242180);
          fullReport = updateReport(
            fullReport,
            `Email envoyé: ${interview.user.email}, Sujet: ${variables.emailSubject}`
          );
        } else if (
          moment(interview.createdAt)
            .add(interview.relance1Hours, "hours")
            .isSame(moment(), "day")
        ) {
          variables.emailSubject = `ACTION REQUISE [RELANCE 1] : Vous avez un sondage en attente de votre réponse`;
          await sendMails([interview.user.email], variables, 6242180);
          fullReport = updateReport(
            fullReport,
            `Email envoyé: ${interview.user.email}, Sujet: ${variables.emailSubject}`
          );
        }
      }
      fullReport = updateReport(fullReport, `BIG_SEPARATION`);
    }
    fullReport = updateReport(fullReport, "Cron exécuté avec success");
    return fullReport;
  } catch (error) {
    throw { error: error, fullReport: fullReport };
  }
};

module.exports = handleInterviewRelance;
