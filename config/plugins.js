module.exports = ({ env }) => ({
  "users-permissions": {
    config: {
      ratelimit: {
        interval: 60000,
        max: 100000,
      },
    },
  },
  upload: {
    config: {
      providerOptions: {
        localServer: {
          maxage: 900000,
        },
      },
      sizeLimit: 1024 * 1024 * 1024, // 1 GB
    },
  },
  email: {
    config: {
      provider: "strapi-provider-email-mailjet",
      providerOptions: {
        publicApiKey: env("MAILJET_PUBLIC_KEY"),
        secretApiKey: env("MAILJET_SECRET_KEY"),
      },
      settings: {
        defaultFrom: "notifications@agilix.io",
        // defaultFromName: "AGILIX - Notifications",
      },
    },
  },
  graphql: {
    config: {
      endpoint: "/graphql",
      shadowCRUD: true,
      playgroundAlways: true,
      depthLimit: 1000,
      amountLimit: 100,
      apolloServer: {
        tracing: true,
        introspection: true,
      },
    },
  },
});
