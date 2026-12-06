import {
  Group, Input, Menu, MenuOpen, Person, Quiz,
} from '@mui/icons-material';
import {
  Box,
  Collapse,
  Divider,
  Drawer,
  IconButton,
  List,
  SvgIconTypeMap,
  Toolbar,
  Tooltip,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import React, {
  useCallback, useEffect, useMemo, useState,
} from 'react';
import { useTranslation } from 'react-i18next';
import { Link as RouterLink, useLocation } from 'react-router';
import Text from '../../../components/Text';
import { useAuth } from '../../../hooks/useAuth';
import Version from '../../../utils/Version';
import NavItem from './NavItem';
import { OverridableComponent } from '../../../utils/OverridableComponent';

interface Props {
  onMobileClose: () => void;
  openMobile: boolean;
}

interface MenuItem {
  href?: string;
  icon: OverridableComponent<SvgIconTypeMap<Record<string, unknown>, 'svg'>> & {
    muiName: string;
  };
  title: string;
  notifications?: number;
  nestedList?: MenuItem[];
  id?: string;
}

function NavBar({ onMobileClose, openMobile }: Props) {
  const { pathname } = useLocation();
  const desktop = useMediaQuery(useTheme().breakpoints.up('lg'));

  const [minimized, setMinimized] = useState(
    localStorage.getItem('menu:minimized') === 'true',
  );

  const auth = useAuth();
  const { t } = useTranslation();

  const items: MenuItem[] = useMemo(
    () =>
      [
        auth.user.admin
          ? {
            href: '/app/admin/user/list',
            icon: Group,
            title: t('userList'),
          }
          : null,
        {
          icon: Quiz,
          title: t('examples'),
          nestedList: [
            {
              href: '/app/todo',
              icon: Quiz,
              title: t('TODO 1'),
            },
            {
              href: '/app/todo',
              icon: Quiz,
              title: t('TODO 2'),
            },
            {
              href: '/app/todo',
              icon: Quiz,
              title: t('TODO 3'),
            },
            {
              href: '/app/todo',
              icon: Quiz,
              title: t('TODO 4'),
            },
          ],
        },
      ].filter(Boolean) as MenuItem[],
    [auth.user.admin, t],
  );

  const route = useMemo(() => {
    const expanded: string[] = [];
    let selected = '';

    function visit(item: MenuItem): boolean {
      const id = item.id || item.title;
      const matchingChildren = item.nestedList?.map(visit);

      if (matchingChildren?.some(Boolean)) {
        expanded.push(id);

        return true;
      }

      if (item.href === pathname) {
        selected = id;

        return true;
      }

      return false;
    }

    items.forEach(visit);

    return {
      expanded,
      selected,
    };
  }, [items, pathname]);

  const [menu, setMenu] = useState(() => ({
    route,
    expanded: new Set(route.expanded),
    selected: route.selected,
  }));

  if (menu.route !== route) {
    setMenu({
      route,
      expanded: new Set([...menu.expanded, ...route.expanded]),
      selected: route.selected || menu.selected,
    });
  }

  /**
   * Enlarge/Retract the menu
   */
  const handleMenuResize = useCallback(() => {
    // Store preference locally
    localStorage.setItem('menu:minimized', minimized ? 'false' : 'true');

    setMinimized(!minimized);
  }, [minimized]);

  const handleOpen = useCallback((title: string) => () => {
    setMenu(previous => {
      const expanded = new Set(previous.expanded);

      if (expanded.has(title)) {
        expanded.delete(title);
      } else {
        expanded.add(title);
      }

      return {
        ...previous,
        expanded,
        selected: title,
      };
    });
  }, []);

  useEffect(() => {
    if (!openMobile && onMobileClose) {
      onMobileClose();
    }
  }, [pathname, onMobileClose, openMobile]);

  const content = (
    <Box sx={{
      display: 'flex',
      flexDirection: 'column',
      height: '100%',
    }}>
      <Box
        sx={{
          alignItems: 'center',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          minHeight: 8 * 6,
        }}
      >
        {(!minimized || openMobile) && (
          <Text color="textPrimary" h5>
            {auth.user.person.firstName} {auth.user.person.lastName}
          </Text>
        )}
      </Box>
      <Divider />

      {!desktop && (
        <>
          <Toolbar>
            <RouterLink to="/app/account">
              <IconButton size="large">
                <Tooltip title="Account">
                  <Person />
                </Tooltip>
              </IconButton>
            </RouterLink>
            <IconButton color="inherit" size="large">
              <Tooltip title="Logout">
                <Input />
              </Tooltip>
            </IconButton>
          </Toolbar>
          <Divider />
        </>
      )}

      <Box sx={{ p: 0 }}>
        <List sx={{
          width: 1,
          pt: 0,
        }}>
          {items.map(
            item =>
              item && (
                <Box key={item.title}>
                  <NavItem
                    href={item.href}
                    icon={item.icon}
                    minimized={minimized && !openMobile}
                    notifications={item.notifications}
                    onClick={handleOpen(item.id || item.title)}
                    selected={menu.selected === (item.id || item.title)}
                    title={minimized && !openMobile ? '' : item.title}
                    hasChildren={!!item.nestedList}
                  />
                  {item.nestedList ? (
                    <Collapse
                      in={menu.expanded.has(item.id || item.title)}
                      timeout="auto"
                      unmountOnExit
                    >
                      <List
                        component="div"
                        disablePadding
                        sx={{ pl: minimized ? 2 : 3 }}
                      >
                        {item.nestedList.map(nestedItem => (
                          <Box key={nestedItem.title}>
                            <NavItem
                              href={nestedItem.href}
                              icon={nestedItem.icon}
                              key={nestedItem.title}
                              minimized={minimized && !openMobile}
                              nestedItem
                              notifications={nestedItem.notifications}
                              onClick={handleOpen(
                                nestedItem.id || nestedItem.title,
                              )}
                              selected={
                                menu.selected === (nestedItem.id || nestedItem.title)
                              }
                              title={
                                minimized && !openMobile ? '' : nestedItem.title
                              }
                              hasChildren={!!nestedItem.nestedList}
                            />
                            {nestedItem.nestedList ? (
                              <Collapse
                                in={menu.expanded.has(nestedItem.id || nestedItem.title)}
                                timeout="auto"
                                unmountOnExit
                              >
                                <List
                                  component="div"
                                  disablePadding
                                  sx={{ pl: minimized ? 1 : 3 }}
                                >
                                  {nestedItem.nestedList.map(
                                    nestedNestedItem => (
                                      <NavItem
                                        href={nestedNestedItem.href}
                                        icon={nestedNestedItem.icon}
                                        key={nestedNestedItem.title}
                                        minimized={minimized && !openMobile}
                                        selected={
                                          menu.selected ===
                                          (nestedNestedItem.id ||
                                            nestedNestedItem.title)
                                        }
                                        nestedItem
                                        notifications={
                                          nestedNestedItem.notifications
                                        }
                                        title={
                                          minimized && !openMobile
                                            ? ''
                                            : nestedNestedItem.title
                                        }
                                      />
                                    ),
                                  )}
                                </List>
                              </Collapse>
                            ) : null}
                          </Box>
                        ))}
                      </List>
                    </Collapse>
                  ) : null}
                </Box>
              ),
          )}
        </List>
      </Box>
      <Box sx={{ flexGrow: 1 }} />
      <Box sx={{
        bgcolor: 'background.dark',
        m: 2,
        p: 2,
      }}>
        {!minimized && !openMobile && (
          <Text align="center" body2>
            PREVIEW - v{Version}
          </Text>
        )}
      </Box>
    </Box>
  );

  return (
    <>
      {!desktop && (
        <Drawer
          anchor="left"
          onClose={onMobileClose}
          open={openMobile}
          sx={{
            '& .MuiDrawer-paper': {
              width: 8 * 32,
              zIndex: 99,
            },
          }}
          variant="temporary"
        >
          {content}
        </Drawer>
      )}
      {desktop && (
        <>
          <Tooltip title={minimized ? t('maximize') : t('minimize')}>
            <IconButton
              onClick={handleMenuResize}
              size="large"
              sx={{
                position: 'absolute',
                top: 8 * 8,
                left: 8 * 1,
                zIndex: 1201,
              }}
            >
              {minimized ? <Menu /> : <MenuOpen />}
            </IconButton>
          </Tooltip>
          <Drawer
            anchor="left"
            open
            sx={{
              '& .MuiDrawer-paper': {
                width: 8 * 32,
                height: 'calc(100% - 64px)',
                position: 'relative',
                mt: 8,
                ...(minimized
                  ? {
                    width: 8 * 8,
                    overflow: 'hidden',
                  }
                  : null),
              },
            }}
            variant="persistent"
          >
            {content}
          </Drawer>
        </>
      )}
    </>
  );
}

export default NavBar;
