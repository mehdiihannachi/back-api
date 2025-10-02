const checkInactiveCron = require('./checkDisconnected');
const { cronExecution } = require('./cronUtils');
const archiveResolvedTickets = require('./archiveResolvedTickets');
const createMonthlyPlan = require('./createMonthlyPlan');
const handleInterviewRelance = require('./handleRelanceInterviews');
const disconnectUsers = require('./disconnectUsers');

module.exports = {
  '0 0 1 * *': async () => {
    // every first day of a month "0 0 1 * *"
    await cronExecution(createMonthlyPlan, 'Création des plan mensuels pour les sociétés');
  },
  '0 23 * * *': async () => {
    // every day in 23h "0 23 * * *"
    await cronExecution(
      archiveResolvedTickets,
      'Archive des ticket résolus après 72h du dernier message'
    );
  },
  // "0 13 * * 3": async () => {
  //Disabled by eleance request
  //   // every wednesday in 13h "0 13 * * 3"
  //   await cronExecution(
  //     checkInactiveCron,
  //     "Envoi des email pour les utilisateurs inactifs"
  //   );
  // },
  '0 17 * * *': async () => {
    // every day in 17h "0 17 * * *"
    await cronExecution(handleInterviewRelance, 'Relance des sondages par emails');
  },
  '0 0 * * *': async () => {
    // every day in midnight "0 0 * * *"
    await cronExecution(disconnectUsers, 'Déconnexion des utilisateurs');
  }
};
