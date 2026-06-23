const { createHandler } = require('@app-core/server');
const deleteCreatorCard = require('@app/services/creator-card/delete');

module.exports = createHandler({
  path: '/creator-cards/:slug',
  method: 'delete',
  middlewares: [],
  async handler(rc, helpers) {
    const { slug } = rc.params;

    const { message, data } = await deleteCreatorCard(slug, rc.body);
    return {
      status: helpers.http_statuses.HTTP_200_OK,
      message,
      data,
    };
  },
});
