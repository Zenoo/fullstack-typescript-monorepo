/* eslint-disable @typescript-eslint/restrict-template-expressions */
import {
  EmbedBuilder,
  WebhookClient,
  WebhookMessageCreateOptions,
} from 'discord.js';
import { Response } from 'express';
import Env from './Env.js';


const send = async (props: WebhookMessageCreateOptions) => {
  try {
    if (!Env.DISCORD_WEBHOOK_ID) {
      return;
    }

    const webhookClient = new WebhookClient({
      id: Env.DISCORD_WEBHOOK_ID,
      token: Env.DISCORD_WEBHOOK_TOKEN,
    });

    await webhookClient.send(props);
  } catch (error) {
    console.error('Error trying to send a message: ', error);
  }
};

const sendError = async (error: unknown, res?: Response) => {
  try {
    if (!Env.DISCORD_LOGS_WEBHOOK_ID) {
      return;
    }

    const webhookClient = new WebhookClient({
      id: Env.DISCORD_LOGS_WEBHOOK_ID,
      token: Env.DISCORD_LOGS_WEBHOOK_TOKEN,
    });

    const embed = new EmbedBuilder()
      .setColor(0xff0000)
      .setTitle((error instanceof Error ? error.name : 'Unknown error').slice(0, 256))
      .setAuthor({
        name: 'Fullstack Typescript Monorepo',
        iconURL: new URL('/favicon.ico', Env.SELF_URL).href,
      })
      .setDescription(
        `\`\`\`
${error instanceof Error ? error.stack : error}
\`\`\``,
      )
      .setTimestamp();

    if (res) {
      embed.addFields(
        // Request method
        {
          name: 'Method',
          value: res.req.method,
          inline: true,
        },
        // Response status code
        {
          name: 'Status code',
          value: res.statusCode.toString(),
          inline: true,
        },
        // Response status message
        {
          name: 'Status',
          value: res.statusMessage,
          inline: true,
        },
      );

    }

    await webhookClient.send({ embeds: [embed] });
  } catch (err) {
    console.error('Error trying to send a message: ', err);
  }
};

const sendLog = async (message: string) => {
  try {
    if (!Env.DISCORD_LOGS_WEBHOOK_ID) {
      // eslint-disable-next-line no-console
      console.log(message);

      return;
    }

    const webhookClient = new WebhookClient({
      id: Env.DISCORD_LOGS_WEBHOOK_ID,
      token: Env.DISCORD_LOGS_WEBHOOK_TOKEN,
    });

    await webhookClient.send(message);
  } catch (error) {
    console.error('Error trying to send a message: ', error);
  }
};

export default {
  send,
  sendError,
  sendLog,
};
