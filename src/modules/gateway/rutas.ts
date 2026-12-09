import {config} from '../../config/index.ts';
export type NombreServicio = 'users'|'tickets'|'chat';
/**
 * debemios identificar a que serivcio le toca tal ruta, creamos con
 * 
 * 
 */
export interface RutaServicio{
    servicio: NombreServicio;
    destino: string;
    prefijos: string[];
}


export const rutasServicios: RutaServicio[] = [
    {
        servicio: 'users',
        destino: config.servicios.users,
        prefijos: ['/auth', '/usuarios', '/clientes', '/empleados', '/permisos', '/especialidades', '/estados-empleo'],
    },
    {
        servicio: 'tickets',
        destino: config.servicios.tickets,
        prefijos: [
            '/consultas', '/soluciones', '/topicos', '/prioridades',
            '/estados-consulta', '/origenes-solucion', '/estados-solucion', '/tipos-solucion',
        ],
    },
    {
        servicio: 'chat',
        destino: config.servicios.chat,
        prefijos: ['/chats', '/roles-chat', '/tipos-remitente'],
    },
];

export const rutaCoincide = (rutaCompleta:string, prefijos: string[]):boolean =>{
    //valido prefijo limitado exacto, no acepto rutas como '/api/chats-x' si el prefijo es chat se queda ahi
    for (const prefijo of prefijos){
        //prefix /api
        const base=config.api.prefix + prefijo;
        if (rutaCompleta === base) {
            return true;
        }

        if (rutaCompleta.startsWith(base + '/')) {
            return true;
        }


    }

    return false;
};


export const esRutaInterna = (metodo: string, rutaCompleta:string):boolean => {
    //crear una sala (POST /chats) y sumar al tecnico (/chats/internos/...) lo hace tickets por dentro
    //y no debe llegar desde afuera
    const base = config.api.prefix + '/chats';

    if (metodo !== 'POST') {
        return false;
    }

    // express toma /chats// como /chats: se quitan las barras finales antes de comparar
    const sinBarrasFinales = rutaCompleta.replace(/\/+$/, '');
    // express no distingue mayusculas en las rutas, asi que la comparacion tampoco
    const ruta = sinBarrasFinales.toLowerCase();
    return ruta === base || ruta.startsWith(base + '/internos');
}

// lo unico que se usa sin iniciar sesion: la consulta comercial de un invitado, sus topicos y su conversacion
export const esRutaPublica = (metodo: string, rutaCompleta: string): boolean => {
    const publicas = [
        'GET ' + config.api.prefix + '/topicos/comerciales',
        'POST ' + config.api.prefix + '/consultas/comerciales',
    ];
    if (publicas.includes(metodo + ' ' + rutaCompleta)) {
        return true;
    }

    // la sala del invitado lleva el codigo en la direccion. [^/]+ = un solo tramo, lo que sea sin barras
    const base = config.api.prefix + '/chats/invitado/';
    const salaDeInvitado = new RegExp('^' + base + '[^/]+/mensajes$');
    const leeOEscribe = metodo === 'GET' || metodo === 'POST';
    return leeOEscribe && salaDeInvitado.test(rutaCompleta);
};
