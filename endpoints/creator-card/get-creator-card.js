const { createHandler } = require('@app-core/server');
const getCreatorCard = require('@app/services/creator-card/get');

module.exports = createHandler({
  path: '/creator-cards/:slug',
  method: 'get',
  middlewares: [],
  async handler(rc, helpers) {
    const { slug } = rc.params;
    const { access_code: accessCode } = rc.query;

    const { message, data } = await getCreatorCard(slug, accessCode);
    return {
      status: helpers.http_statuses.HTTP_200_OK,
      message,
      data,
    };
  },
});
