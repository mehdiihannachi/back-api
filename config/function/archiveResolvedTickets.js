const { getAdmins, getVisibleByTicket } = require('../../utils/usersUtils');
const { updateReport } = require('./cronUtils');
const moment = require('moment');
const _ = require('lodash');

const archiveResolvedTickets = async () => {
  let fullReport = '';
  try {
    fullReport = updateReport(fullReport, 'Cron lancé');
    const io = strapi.io;
    const tickets = await strapi.entityService.findMany('api::ticket.ticket', {
      filters: { archived: { $eq: false }, statut: { $eq: 2 } },
      populate: {
        organisation: {
          fields: ['id']
        },
        societe: {
          fields: ['id', 'name']
        }
      }
    });
    fullReport = updateReport(fullReport, `Tickets trouvés: ${tickets.length}`);
    for (const ticket of tickets) {
      fullReport = updateReport(fullReport, 'BIG_SEPARATION');
      const [lastMessage] = await strapi.entityService.findMany('api::message.message', {
        sort: 'createdAt:desc',
        limit: 1,
        filters: { ticket: { id: { $eq: ticket?.id } } }
      });
      if (lastMessage) {
        const duration = moment.duration(moment().diff(moment(lastMessage.createdAt))).asHours();
        if (parseInt(duration) >= 48) {
          fullReport = updateReport(
            fullReport,
            `Ticket ${ticket?.id} - ${ticket?.name} de la société ${ticket?.societe?.name} archivé`
          );
          await strapi.entityService.update('api::ticket.ticket', ticket?.id, {
            data: { archived: true }
          });

          await strapi.entityService.create('api::message.message', {
            data: {
              content: 'Ticket archivé automatiquement',
              ticket: ticket.id,
              sender: null,
              type: 18,
              is_internal: false
            }
          });
        }
      }
      const visibleBy = await getVisibleByTicket(ticket?.id, ticket.organisation.id);
      const admins = await getAdmins(ticket.organisation.id);
      const users = _.uniqBy(_.flatten([admins, visibleBy]), function (item) {
        return item?.id;
      });
      for (const user of users) {
        io.to(user?.socketId).emit('toggleTicketArchive', {
          data: {
            id: ticket?.id,
            archived: true,
            ticketId: ticket?.id,
            notificationTitle: 'Ticket archivé',
            sender: ticket?.societe,
            messageContent: `Le ticket ${ticket?.id} - ${ticket?.name} de la société ${ticket?.societe?.name} a été archivé`,
            link: `/${ticket?.id}`,
            organisation: ticket.organisation.id
          }
        });
        fullReport = updateReport(fullReport, `Notification envoyé à ${user?.email}`);
      }
    }
    fullReport = updateReport(fullReport, 'Cron exécuté avec success');
    return fullReport;
  } catch (error) {
    throw { error: error, fullReport: fullReport };
  }
};

module.exports = archiveResolvedTickets;
