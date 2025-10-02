const moment = require("moment");
const { sendMails } = require("../../utils/utils");
const { getAdmins } = require("../../utils/usersUtils");
const { getOrganisationEmailingData } = require("../../utils/getEmailsData");
const { updateReport } = require("./cronUtils");

const checkInactiveCron = async () => {
  let fullReport = "";

  try {
    fullReport = updateReport(fullReport, "Cron lancé");
    const users = await strapi.entityService.findMany(
      "plugin::users-permissions.user",
      {
        fields: ["*"],
        filters: {
          user_org_permissions: {
            archived: { $eq: false },
          },
        },
        populate: {
          user_org_permissions: {
            filters: {
              archived: { $eq: false },
            },
            fields: ["id", "archived"],
            populate: { organisation: { fields: ["id", "name"] } },
          },
        },
      }
    );
    fullReport = updateReport(fullReport, `users trouvées: ${users.length}`);
    const {
      allInactiveUsers,
      usersLastConnectedMoreThan1Month,
      usersLastConnectedMoreThan3Months,
      usersLastConnectedMoreThan6Months,
    } = groupUsersByMonth(users);
    const variables = {
      // Up logo
      organisationLogo:
        "https://link.agilix.io/img2/03ipn/8f44c788-b6f0-4962-8d08-99e0f34beb53/content",
      showUpLogo: "no",
      societyLogo: "",

      // Email title

      // Email Subtitle
      showEmailSubtitle: "ok",
      //todo
      emailSubTitle: "",

      // Email Content
      showEmailContent: "ok",
      emailContent: `Si vous avez besoin d'assistance pour réactiver votre compte ou si vous avez des questions, n'hésitez pas à nous contacter. Notre équipe est à votre disposition pour vous aider. \n
Nous espérons vous revoir bientôt parmi nous !`,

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
      buttonText: "Connexion",
      showButtonIcon: "no",
      buttonIcon: "",
      link: `https://app.agilix.io/`,

      // Intervention buttons
      showInterventionButtons: "no",

      // Second link
      link2: "https://app.agilix.io/",

      // email Sender Name
      senderName: `AGILIX.IO`,

      // email Subject
    };
    fullReport = updateReport(
      fullReport,
      `utilisateurs inactifs: ${allInactiveUsers.length}`
    );

    fullReport = updateReport(
      fullReport,
      `utilisateurs inactifs plus de 1 mois: ${usersLastConnectedMoreThan1Month.length}`
    );
    fullReport = updateReport(
      fullReport,
      `utilisateurs inactifs plus de 3 mois: ${usersLastConnectedMoreThan3Months.length}`
    );
    fullReport = updateReport(
      fullReport,
      `utilisateurs inactifs plus de 6 mois: ${usersLastConnectedMoreThan6Months.length}`
    );

    await sendMails(
      usersLastConnectedMoreThan1Month.map((el) => el.email),
      {
        ...variables,
        emailSubTitle:
          "Cela fait quelque temps que nous n'avons pas eu de vos nouvelles, et nous espérons que tout va bien. Votre compte sur Agilix est inactif depuis plus d'un mois, et nous aimerions beaucoup vous revoir !",
        emailTitle: "Votre compte est inactif depuis plus d'un mois",
        emailSubject: "Votre compte est inactif depuis plus d'un mois",
      }
    );
    fullReport = updateReport(
      fullReport,
      `Email de rappel 1 mois envoyé à : ${usersLastConnectedMoreThan1Month
        .map((el) => el.email)
        .join("\n")}`
    );
    fullReport = updateReport(fullReport, `BIG_SEPARATION`);
    await sendMails(
      usersLastConnectedMoreThan3Months.map((el) => el.email),
      {
        ...variables,
        emailSubTitle:
          "Cela fait quelque temps que nous n'avons pas eu de vos nouvelles, et nous espérons que tout va bien. Votre compte sur Agilix est inactif depuis plus de 3 mois, et nous aimerions beaucoup vous revoir !",
        emailTitle: "Votre compte est inactif depuis plus de 3 mois",
        emailSubject: "Votre compte est inactif depuis plus de 3 mois",
      }
    );
    fullReport = updateReport(
      fullReport,
      `Email de rappel 3 mois envoyé à : ${usersLastConnectedMoreThan3Months
        .map((el) => el.email)
        .join("\n")}`
    );
    fullReport = updateReport(fullReport, `BIG_SEPARATION`);
    await sendMails(
      usersLastConnectedMoreThan6Months.map((el) => el.email),
      {
        ...variables,
        emailSubTitle:
          "Cela fait quelque temps que nous n'avons pas eu de vos nouvelles, et nous espérons que tout va bien. Votre compte sur Agilix est inactif depuis plus de 6 mois, et nous aimerions beaucoup vous revoir !",
        emailTitle: "Votre compte est inactif depuis plus de 6 mois",
        emailSubject: "Votre compte est inactif depuis plus de 6 mois",
      }
    );

    fullReport = updateReport(
      fullReport,
      `Email de rappel 6 mois envoyé à : ${usersLastConnectedMoreThan6Months
        .map((el) => el.email)
        .join("\n")}`
    );
    fullReport = updateReport(fullReport, `BIG_SEPARATION`);
    fullReport = updateReport(
      fullReport,
      `Envoi des emails aux utilisateurs inactifs fini`
    );

    const organisations = groupUsersByOrganisation(allInactiveUsers);
    for (let i = 0; i < organisations.length; i++) {
      const organisation = organisations[i];

      const organisationSupervisors = await getAdmins(
        organisation.organisation.id
      );

      const { fullOrgaUrl, organisationLogo, organisationName } =
        await getOrganisationEmailingData(organisation.organisation.id);

      fullReport = updateReport(
        fullReport,
        `Traitement de l'organisation: #${organisation.organisation.id} ${organisationName}`
      );

      const adminVariables = {
        // Up logo
        organisationLogo: organisationLogo,
        showUpLogo: "no",
        societyLogo: "no",

        // Email title
        emailTitle: `Rapport des utilisateurs inactifs de ${organisationName}`,

        // Email Subtitle
        showEmailSubtitle: "ok",
        emailSubTitle: `Bonjour ${organisationName}, Veuillez trouver ci-dessous la liste des utilisateurs Agilix inactifs depuis plus d'un mois.`,

        // Email Content
        showEmailContent: "ok",
        emailContent:
          organisation.inactiveUsers.length > 0
            ? `<ul style="text-align:left">` +
              organisation.inactiveUsers
                .filter((el) => el.lastConnected)
                .map(
                  (el) =>
                    `<li style="text-align:left;margin-bottom:10px"><strong> ${
                      el.firstName || ""
                    } ${el.lastName || ""}</strong> <br /> ${
                      el.email
                    } <br /> dernière connexion ${moment(
                      el.lastConnected
                    ).format("DD-MM-YYYY à hh:mm")}  </li>`
                )
                .join("") +
              "</ul>"
            : "Aucun utilisateur inactif depuis plus d'un mois n'a été trouvé dans votre organisation.",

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
        buttonText: "Connexion",
        showButtonIcon: "no",
        buttonIcon: "",
        link: `${fullOrgaUrl}`,

        // Intervention buttons
        showInterventionButtons: "no",

        // Second link
        link2: fullOrgaUrl,

        // email Sender Name
        senderName: `AGILIX.IO - ${organisationName}`,

        // email Subject
        emailSubject: `Rapport des utilisateurs inactifs ${organisationName}`,
      };
      await sendMails(
        organisationSupervisors.map((el) => el.email),
        adminVariables
      );
      fullReport = updateReport(
        fullReport,
        `Emails envoyés aux admins de l'organisation #${
          organisation.organisation.id
        } ${organisationName} ${organisationSupervisors
          .map((el) => el.email)
          .join("\n")}`
      );
      fullReport = updateReport(fullReport, `BIG_SEPARATION`);
    }
    fullReport = updateReport(fullReport, "Cron exécuté avec success");
    return fullReport;
  } catch (error) {
    throw { error: error, fullReport: fullReport };
  }
};

const groupUsersByMonth = (users) => {
  const currentDate = moment();
  const usersLastConnectedMoreThan1Month = [];
  const usersLastConnectedMoreThan3Months = [];
  const usersLastConnectedMoreThan6Months = [];

  // Iterate over the users and sort them into arrays based on lastConnected date
  users.forEach((user) => {
    if (user.lastConnected) {
      const lastConnectedDate = moment(user.lastConnected);
      const diffInMonths = currentDate.diff(lastConnectedDate, "months");

      // Categorize users into different groups based on how long ago they connected
      if (diffInMonths > 6) {
        usersLastConnectedMoreThan6Months.push(user);
      } else if (diffInMonths > 3) {
        usersLastConnectedMoreThan3Months.push(user);
      } else if (diffInMonths > 1) {
        usersLastConnectedMoreThan1Month.push(user);
      }
    }
  });
  return {
    allInactiveUsers: [
      ...usersLastConnectedMoreThan1Month,
      ...usersLastConnectedMoreThan3Months,
      ...usersLastConnectedMoreThan6Months,
    ],
    usersLastConnectedMoreThan1Month,
    usersLastConnectedMoreThan3Months,
    usersLastConnectedMoreThan6Months,
  };
};

const groupUsersByOrganisation = (users) => {
  const groupedByOrganisation = {};

  users.forEach((user) => {
    // Iterate over the organizations that the user belongs to
    user.user_org_permissions.forEach((permission) => {
      const orgId = permission.organisation.id;
      const orgName = permission.organisation.name;

      // If the organization is not yet in the grouped object, initialize it
      if (!groupedByOrganisation[orgId]) {
        groupedByOrganisation[orgId] = {
          organisation: { id: orgId, name: orgName },
          inactiveUsers: [],
        };
      }

      // Add the user to the corresponding organization's user list
      groupedByOrganisation[orgId].inactiveUsers.push({
        id: user.id,
        lastConnected: user.lastConnected,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
      });
    });
  });

  // Convert the object to an array of organizations with their users
  return Object.values(groupedByOrganisation);
};

module.exports = checkInactiveCron;
