import {
  Avatar,
  Box,
  Card,
  CardActions,
  CardContent,
  Divider,
} from '@mui/material';
import dayjs from 'dayjs';
import React from 'react';
import Text from '../../../components/Text';
import { useAuth } from '../../../hooks/useAuth';

function Profile({ ...rest }) {
  const auth = useAuth();

  return (
    <Card {...rest}>
      <CardContent>
        <Box sx={{
          alignItems: 'center',
          display: 'flex',
          flexDirection: 'column',
        }}>
          <Avatar
            sx={{
              height: 100,
              width: 100,
            }}
          />
          <Text color="textPrimary" gutterBottom h3>
            {auth.user.person.firstName} {auth.user.person.lastName}
          </Text>
          <Text body1 color="textSecondary">
            {`${dayjs().format('HH:mm')}`}
          </Text>
        </Box>
      </CardContent>
      <Divider />
      <CardActions />
    </Card>
  );
}

export default Profile;
