const SECRET_VARS = typeof SECRETS !== 'undefined' ? SECRETS : {};

const CONFIG = {
    HOMEY_ID: SECRET_VARS.HOMEY_ID || '',
    HOMEY_IP: SECRET_VARS.HOMEY_IP || '',
    BUTTONS_JSON_PATH: 'data/buttons.json',
    ICONS_JSON_PATH: 'data/icons.json',
    THEMES_JSON_PATH: 'data/themes.json',
    STORAGE_KEY: 'homey_dashboard_buttons',
    BACKUP_STATE_KEY: 'homey_dashboard_backup_state',
    BACKUP_COOKIE_NAME: 'homey_backup_state',
    COOKIE_MAX_AGE_SECONDS: 60 * 60 * 24 * 365 * 10, // 10 år

    DEFAULT_ICONS: {
        bolt: {
            name: 'Blixt',
            svg: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon>'
        },
        home: {
            name: 'Hem',
            svg: '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path><polyline points="9 22 9 12 15 12 15 22"></polyline>'
        },
        lamp: {
            name: 'Lampa',
            svg: '<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"></path><path d="M9 18h6"></path><path d="M10 22h4"></path>'
        },
        moon: {
            name: 'Måne',
            svg: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"></path>'
        },
        shield: {
            name: 'Larm',
            svg: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"></path>'
        }
    },

    DEFAULT_THEMES: [
        { id: 'amber',   className: 'theme-amber',   color: '#fbbf24', label: 'Gul' },
        { id: 'blue',    className: 'theme-blue',    color: '#38bdf8', label: 'Blå' },
        { id: 'emerald', className: 'theme-emerald', color: '#34d399', label: 'Grön' },
        { id: 'purple',  className: 'theme-purple',  color: '#c084fc', label: 'Lila' },
        { id: 'rose',    className: 'theme-rose',    color: '#fb7185', label: 'Rosa' }
    ]
};

const DASHBOARD_CONFIG = {
    starCount: 85,
    svDays: ['Söndag', 'Måndag', 'Tisdag', 'Onsdag', 'Torsdag', 'Fredag', 'Lördag'],
    svMonths: [
        'januari', 'februari', 'mars', 'april', 'maj', 'juni',
        'juli', 'augusti', 'september', 'oktober', 'november', 'december'
    ],
    clouds: [
        { top: '12%', width: '320px', height: '75px', duration: '95s',  delay: '-15s' },
        { top: '24%', width: '440px', height: '95px', duration: '130s', delay: '-60s' },
        { top: '18%', width: '260px', height: '60px', duration: '85s',  delay: '-40s' },
        { top: '34%', width: '380px', height: '80px', duration: '115s', delay: '-85s' },
        { top: '8%',  width: '290px', height: '65px', duration: '105s', delay: '-5s' }
    ],
    skyKeyframes: [
        { hour: 0.0,  top: '#050814', mid: '#0b132b', bot: '#1c2541', stars: 1.0,  clouds: 0.05, label: 'Midnatt' },
        { hour: 4.5,  top: '#090d1e', mid: '#16213e', bot: '#2b2d42', stars: 0.85, clouds: 0.1,  label: 'Tidig morgon' },
        { hour: 6.0,  top: '#1e293b', mid: '#6d4c7d', bot: '#f59e0b', stars: 0.25, clouds: 0.45, label: 'Soluppgång' },
        { hour: 7.5,  top: '#1d4ed8', mid: '#3b82f6', bot: '#93c5fd', stars: 0.0,  clouds: 0.75, label: 'Morgon' },
        { hour: 12.0, top: '#0284c7', mid: '#38bdf8', bot: '#bae6fd', stars: 0.0,  clouds: 0.85, label: 'Dag' },
        { hour: 16.5, top: '#0369a1', mid: '#60a5fa', bot: '#fde68a', stars: 0.0,  clouds: 0.75, label: 'Eftermiddag' },
        { hour: 18.5, top: '#1e1b4b', mid: '#9d174d', bot: '#f97316', stars: 0.2,  clouds: 0.55, label: 'Solnedgång' },
        { hour: 20.0, top: '#0f172a', mid: '#1e1b4b', bot: '#312e81', stars: 0.75, clouds: 0.15, label: 'Skymning' },
        { hour: 22.0, top: '#070b19', mid: '#0f172a', bot: '#1e293b', stars: 0.95, clouds: 0.05, label: 'Kväll' },
        { hour: 24.0, top: '#050814', mid: '#0b132b', bot: '#1c2541', stars: 1.0,  clouds: 0.05, label: 'Midnatt' }
    ]
};