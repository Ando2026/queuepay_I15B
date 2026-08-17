--
-- PostgreSQL database dump
--

-- Dumped from database version 16.14
-- Dumped by pg_dump version 17.5

-- Started on 2026-08-14 03:49:54

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- TOC entry 870 (class 1247 OID 32844)
-- Name: NotificationChannel; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."NotificationChannel" AS ENUM (
    'SMS',
    'PUSH',
    'EMAIL'
);


ALTER TYPE public."NotificationChannel" OWNER TO postgres;

--
-- TOC entry 873 (class 1247 OID 32852)
-- Name: NotificationStatus; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."NotificationStatus" AS ENUM (
    'PENDING',
    'SENT',
    'DELIVERED',
    'FAILED'
);


ALTER TYPE public."NotificationStatus" OWNER TO postgres;

--
-- TOC entry 867 (class 1247 OID 32832)
-- Name: NotificationType; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."NotificationType" AS ENUM (
    'TICKET_READY',
    'CALL_ALERT',
    'PAYMENT_CONFIRMATION',
    'WAITING_UPDATE',
    'SERVICE_CANCELED'
);


ALTER TYPE public."NotificationType" OWNER TO postgres;

--
-- TOC entry 861 (class 1247 OID 32812)
-- Name: Priority; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."Priority" AS ENUM (
    'STANDARD',
    'URGENT',
    'VIP'
);


ALTER TYPE public."Priority" OWNER TO postgres;

--
-- TOC entry 852 (class 1247 OID 32783)
-- Name: Role; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."Role" AS ENUM (
    'CLIENT',
    'AGENT',
    'ADMIN',
    'SUPER_ADMIN'
);


ALTER TYPE public."Role" OWNER TO postgres;

--
-- TOC entry 864 (class 1247 OID 32820)
-- Name: TicketStatus; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."TicketStatus" AS ENUM (
    'WAITING',
    'CALLED',
    'SERVED',
    'CANCELLED',
    'NO_SHOW'
);


ALTER TYPE public."TicketStatus" OWNER TO postgres;

--
-- TOC entry 858 (class 1247 OID 32802)
-- Name: TransactionStatus; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."TransactionStatus" AS ENUM (
    'PENDING',
    'SUCCESS',
    'FAILED',
    'REFUNDED'
);


ALTER TYPE public."TransactionStatus" OWNER TO postgres;

--
-- TOC entry 855 (class 1247 OID 32792)
-- Name: TransactionType; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."TransactionType" AS ENUM (
    'DEPOSIT',
    'PAYMENT',
    'REFUND',
    'WITHDRAWAL'
);


ALTER TYPE public."TransactionType" OWNER TO postgres;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- TOC entry 215 (class 1259 OID 32771)
-- Name: _prisma_migrations; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public._prisma_migrations (
    id character varying(36) NOT NULL,
    checksum character varying(64) NOT NULL,
    finished_at timestamp with time zone,
    migration_name character varying(255) NOT NULL,
    logs text,
    rolled_back_at timestamp with time zone,
    started_at timestamp with time zone DEFAULT now() NOT NULL,
    applied_steps_count integer DEFAULT 0 NOT NULL
);


ALTER TABLE public._prisma_migrations OWNER TO postgres;

--
-- TOC entry 224 (class 1259 OID 41784)
-- Name: agents; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.agents (
    id text NOT NULL,
    user_id text NOT NULL,
    guichet_nom text NOT NULL,
    guichet_numero integer NOT NULL,
    horaires jsonb,
    tickets_traites integer DEFAULT 0 NOT NULL,
    temps_moyen double precision,
    taux_absence double precision,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.agents OWNER TO postgres;

--
-- TOC entry 223 (class 1259 OID 32933)
-- Name: audit_logs; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.audit_logs (
    id text NOT NULL,
    user_id text NOT NULL,
    action text NOT NULL,
    entity text NOT NULL,
    entity_id text,
    details jsonb,
    ip_address text,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.audit_logs OWNER TO postgres;

--
-- TOC entry 222 (class 1259 OID 32924)
-- Name: notifications; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.notifications (
    id text NOT NULL,
    user_id text NOT NULL,
    type public."NotificationType" NOT NULL,
    channel public."NotificationChannel" NOT NULL,
    title text NOT NULL,
    body text NOT NULL,
    data jsonb,
    status public."NotificationStatus" DEFAULT 'PENDING'::public."NotificationStatus" NOT NULL,
    sent_at timestamp(3) without time zone,
    error text,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.notifications OWNER TO postgres;

--
-- TOC entry 220 (class 1259 OID 32900)
-- Name: queues; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.queues (
    id text NOT NULL,
    service_id text NOT NULL,
    name text DEFAULT 'File principale'::text NOT NULL,
    capacity integer DEFAULT 50 NOT NULL,
    priority public."Priority" DEFAULT 'STANDARD'::public."Priority" NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    estimated_wait integer,
    current_position integer DEFAULT 0 NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL,
    agent_id text
);


ALTER TABLE public.queues OWNER TO postgres;

--
-- TOC entry 219 (class 1259 OID 32890)
-- Name: services; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.services (
    id text NOT NULL,
    name text NOT NULL,
    description text,
    category text NOT NULL,
    city text NOT NULL,
    address text,
    entity_name text NOT NULL,
    entity_logo text,
    schedule jsonb,
    ticket_price double precision DEFAULT 0 NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.services OWNER TO postgres;

--
-- TOC entry 221 (class 1259 OID 32913)
-- Name: tickets; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.tickets (
    id text NOT NULL,
    queue_id text NOT NULL,
    user_id text NOT NULL,
    ticket_number integer NOT NULL,
    "position" integer DEFAULT 0 NOT NULL,
    status public."TicketStatus" DEFAULT 'WAITING'::public."TicketStatus" NOT NULL,
    estimated_call_time timestamp(3) without time zone,
    called_at timestamp(3) without time zone,
    served_at timestamp(3) without time zone,
    cancelled_at timestamp(3) without time zone,
    qr_code text,
    notified_at timestamp(3) without time zone,
    is_priority boolean DEFAULT false NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.tickets OWNER TO postgres;

--
-- TOC entry 218 (class 1259 OID 32881)
-- Name: transactions; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.transactions (
    id text NOT NULL,
    wallet_id text NOT NULL,
    type public."TransactionType" NOT NULL,
    amount double precision NOT NULL,
    description text,
    reference text,
    status public."TransactionStatus" DEFAULT 'PENDING'::public."TransactionStatus" NOT NULL,
    metadata jsonb,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.transactions OWNER TO postgres;

--
-- TOC entry 216 (class 1259 OID 32861)
-- Name: users; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.users (
    id text NOT NULL,
    first_name text NOT NULL,
    last_name text NOT NULL,
    phone text NOT NULL,
    password_hash text NOT NULL,
    email text,
    role public."Role" DEFAULT 'CLIENT'::public."Role" NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    is_verified boolean DEFAULT false NOT NULL,
    otp_code text,
    otp_expires_at timestamp(3) without time zone,
    last_login timestamp(3) without time zone,
    refresh_token text,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.users OWNER TO postgres;

--
-- TOC entry 217 (class 1259 OID 32872)
-- Name: wallets; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.wallets (
    id text NOT NULL,
    user_id text NOT NULL,
    balance double precision DEFAULT 0 NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.wallets OWNER TO postgres;

--
-- TOC entry 4905 (class 0 OID 32771)
-- Dependencies: 215
-- Data for Name: _prisma_migrations; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public._prisma_migrations (id, checksum, finished_at, migration_name, logs, rolled_back_at, started_at, applied_steps_count) FROM stdin;
19df3071-8f51-4045-bb23-5bd39dc68192	61cfdf81f3994a1af340574c0d65e9948683d5e6f43705644c627bb4f9ae6ec9	2026-07-18 08:23:22.194223+03	20260718052322_init	\N	\N	2026-07-18 08:23:22.022031+03	1
c0d8432f-4edf-469b-951e-db9b4b1aad53	4247d83bff3b9de59b0a63d77f6bd93b7de9f51b0f6fa15ee381f064246da356	2026-08-12 20:24:09.813544+03	20260812172409_add_agent_model	\N	\N	2026-08-12 20:24:09.780555+03	1
\.


--
-- TOC entry 4914 (class 0 OID 41784)
-- Dependencies: 224
-- Data for Name: agents; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.agents (id, user_id, guichet_nom, guichet_numero, horaires, tickets_traites, temps_moyen, taux_absence, is_active, created_at, updated_at) FROM stdin;
cmsrhzuw50002vwf8dgj2xya6	cmsrhzuuz0000vwf8x2x6dzoz	Guichet VIP	2	null	0	\N	\N	t	2026-08-13 12:32:08.741	2026-08-13 12:32:08.741
cmsr2ed660002vwqkqzdngvus	cmsr2ed530000vwqk4j562uwb	Guichet principale	1	null	0	\N	\N	t	2026-08-13 05:15:31.758	2026-08-13 12:32:12.671
\.


--
-- TOC entry 4913 (class 0 OID 32933)
-- Dependencies: 223
-- Data for Name: audit_logs; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.audit_logs (id, user_id, action, entity, entity_id, details, ip_address, created_at) FROM stdin;
\.


--
-- TOC entry 4912 (class 0 OID 32924)
-- Dependencies: 222
-- Data for Name: notifications; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.notifications (id, user_id, type, channel, title, body, data, status, sent_at, error, created_at) FROM stdin;
\.


--
-- TOC entry 4910 (class 0 OID 32900)
-- Dependencies: 220
-- Data for Name: queues; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.queues (id, service_id, name, capacity, priority, is_active, estimated_wait, current_position, created_at, updated_at, agent_id) FROM stdin;
cmsr2fibd0004vwqkxh7q8s0e	cms49oare0006vwbw9i88juts	File public	50	STANDARD	t	\N	3	2026-08-13 05:16:25.081	2026-08-14 00:16:45.911	cmsr2ed660002vwqkqzdngvus
cmsri54is0005vwf8pbefd7of	cmsri3eiq0003vwf8j4hn4uh4	Guichet 2	5	VIP	t	\N	1	2026-08-13 12:36:14.5	2026-08-13 21:19:27.354	cmsrhzuw50002vwf8dgj2xya6
\.


--
-- TOC entry 4909 (class 0 OID 32890)
-- Dependencies: 219
-- Data for Name: services; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.services (id, name, description, category, city, address, entity_name, entity_logo, schedule, ticket_price, is_active, created_at, updated_at) FROM stdin;
cmsri3eiq0003vwf8j4hn4uh4	BMOI Majunga	Banque	ADMIN	Mahajanga	\N	Commune urbaine de Mahajanga	\N	\N	4000	t	2026-08-13 12:34:54.113	2026-08-13 23:27:34.392
cms3gpsg50000vwkk187caqsk	grbtg	ergregr	derer	zrtt	\N	rfzgeg	\N	\N	6	f	2026-07-27 16:49:51.173	2026-07-28 06:02:36.434
cms4999r70003vwbwfqdc1je0	Guichet 1	Je ne sais pas 	commerce	Mahajanga	\N	Aaaa	\N	\N	3000	f	2026-07-28 06:08:49.315	2026-08-08 13:22:48.844
cms49oare0006vwbw9i88juts	Banque Madagascar	Service bancaire	Banque	Majunga	\N	 Banque Madagascar	\N	\N	2000	t	2026-07-28 06:20:30.458	2026-08-13 23:27:33.199
\.


--
-- TOC entry 4911 (class 0 OID 32913)
-- Dependencies: 221
-- Data for Name: tickets; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.tickets (id, queue_id, user_id, ticket_number, "position", status, estimated_call_time, called_at, served_at, cancelled_at, qr_code, notified_at, is_priority, created_at, updated_at) FROM stdin;
cmsri6nmx0007vwf87x5b4edq	cmsri54is0005vwf8pbefd7of	cmsr5hznv0000vwpsaypawlju	1	1	SERVED	2026-08-13 12:42:25.879	2026-08-13 12:37:36.056	2026-08-13 12:37:39.934	\N	TICKET-cmsri54is0005vwf8pbefd7of-1	\N	f	2026-08-13 12:37:25.929	2026-08-13 12:37:39.936
cmsrzfhbc000dvwf8lirs2cl2	cmsri54is0005vwf8pbefd7of	cmsr2hrab0005vwqk3po1d5u3	2	1	SERVED	2026-08-13 20:45:11.096	2026-08-13 20:40:43.364	2026-08-13 20:40:53.228	\N	TICKET-cmsri54is0005vwf8pbefd7of-2	\N	f	2026-08-13 20:40:11.112	2026-08-13 20:40:53.229
cmsrzw6ob000jvwf8rx7eu21p	cmsri54is0005vwf8pbefd7of	cmsr2hrab0005vwqk3po1d5u3	3	1	SERVED	2026-08-13 20:58:10.469	2026-08-13 20:53:14.501	2026-08-13 21:18:23.43	\N	TICKET-cmsri54is0005vwf8pbefd7of-3	\N	f	2026-08-13 20:53:10.475	2026-08-13 21:18:23.431
cmss0ssva0003vwloybw7zibk	cmsri54is0005vwf8pbefd7of	cmsr2hrab0005vwqk3po1d5u3	4	1	SERVED	2026-08-13 21:23:32.23	2026-08-13 21:18:35.128	2026-08-13 21:18:42.697	\N	TICKET-cmsri54is0005vwf8pbefd7of-4	\N	f	2026-08-13 21:18:32.231	2026-08-13 21:18:42.698
cmsr3xj060003vw8434v06e5g	cmsr2fibd0004vwqkxh7q8s0e	cmsr2hrab0005vwqk3po1d5u3	6	1	SERVED	2026-08-13 06:03:25.397	2026-08-13 06:43:57.76	2026-08-13 06:44:05.464	\N	TICKET-cmsr2fibd0004vwqkxh7q8s0e-6	\N	f	2026-08-13 05:58:25.398	2026-08-13 06:44:05.466
cmsr5i2dy0004vwpsovlg7fuj	cmsr2fibd0004vwqkxh7q8s0e	cmsr5hznv0000vwpsaypawlju	7	2	SERVED	2026-08-13 06:52:23.252	2026-08-13 06:44:09.258	2026-08-13 06:44:12.09	\N	TICKET-cmsr2fibd0004vwqkxh7q8s0e-7	2026-08-13 06:43:57.769	f	2026-08-13 06:42:23.254	2026-08-13 06:44:12.091
cmsr2hwfu0009vwqkobrjabvp	cmsr2fibd0004vwqkxh7q8s0e	cmsr2hrab0005vwqk3po1d5u3	1	1	SERVED	2026-08-13 05:23:16.697	2026-08-13 05:19:04.098	2026-08-13 05:19:11.091	\N	TICKET-cmsr2fibd0004vwqkxh7q8s0e-1	\N	f	2026-08-13 05:18:16.698	2026-08-13 05:19:11.092
cmss0tzef0009vwlocvsx38fc	cmsri54is0005vwf8pbefd7of	cmsr2hrab0005vwqk3po1d5u3	5	1	SERVED	2026-08-13 21:24:27.344	2026-08-13 21:19:44.379	2026-08-13 21:19:46.399	\N	TICKET-cmsri54is0005vwf8pbefd7of-5	\N	f	2026-08-13 21:19:27.352	2026-08-13 21:19:46.4
cmsr2i79h000bvwqkw3j0tw9e	cmsr2fibd0004vwqkxh7q8s0e	cmsr2hrab0005vwqk3po1d5u3	2	1	SERVED	2026-08-13 05:28:30.724	2026-08-13 05:19:14.47	2026-08-13 05:19:16.137	\N	TICKET-cmsr2fibd0004vwqkxh7q8s0e-2	\N	f	2026-08-13 05:18:30.725	2026-08-13 05:19:16.139
cmsr5kvk60006vwpsjouafe5a	cmsr2fibd0004vwqkxh7q8s0e	cmsr5hznv0000vwpsaypawlju	8	1	SERVED	2026-08-13 06:49:34.373	2026-08-13 06:44:49.771	2026-08-13 06:44:52.767	\N	TICKET-cmsr2fibd0004vwqkxh7q8s0e-8	\N	f	2026-08-13 06:44:34.374	2026-08-13 06:44:52.769
cmss2rta50005vwa4bu8cynr8	cmsr2fibd0004vwqkxh7q8s0e	cmss10f8a000avwlokx3134d3	21	1	SERVED	2026-08-13 22:18:45.34	2026-08-13 22:14:40.208	2026-08-13 22:14:48.478	\N	TICKET-cmsr2fibd0004vwqkxh7q8s0e-21	\N	f	2026-08-13 22:13:45.342	2026-08-13 22:14:48.48
cmsr2ial7000dvwqkfsx113s8	cmsr2fibd0004vwqkxh7q8s0e	cmsr2hrab0005vwqk3po1d5u3	3	1	SERVED	2026-08-13 05:33:35.034	2026-08-13 05:19:17.744	2026-08-13 05:19:22.642	\N	TICKET-cmsr2fibd0004vwqkxh7q8s0e-3	\N	f	2026-08-13 05:18:35.035	2026-08-13 05:19:22.643
cmsr2idcd000fvwqk6tkahe06	cmsr2fibd0004vwqkxh7q8s0e	cmsr2hrab0005vwqk3po1d5u3	4	1	SERVED	2026-08-13 05:38:38.603	2026-08-13 05:19:20.832	2026-08-13 05:19:23.584	\N	TICKET-cmsr2fibd0004vwqkxh7q8s0e-4	\N	f	2026-08-13 05:18:38.605	2026-08-13 05:19:23.585
cmsr3kc2t0001vw84qg1jhl76	cmsr2fibd0004vwqkxh7q8s0e	cmsr2hrab0005vwqk3po1d5u3	5	1	SERVED	2026-08-13 05:53:09.892	2026-08-13 05:48:58.488	2026-08-13 05:49:20.473	\N	TICKET-cmsr2fibd0004vwqkxh7q8s0e-5	\N	f	2026-08-13 05:48:09.893	2026-08-13 05:49:20.474
cmss5gv9c0003vwm0fkloq542	cmsr2fibd0004vwqkxh7q8s0e	cmss10f8a000avwlokx3134d3	22	1	SERVED	2026-08-13 23:34:13.531	2026-08-13 23:31:25.56	2026-08-13 23:31:34.47	\N	TICKET-cmsr2fibd0004vwqkxh7q8s0e-22	\N	f	2026-08-13 23:29:13.536	2026-08-13 23:31:34.472
cmss5w8ds0009vwm0mm0gxm8c	cmsr2fibd0004vwqkxh7q8s0e	cmss10f8a000avwlokx3134d3	23	1	CANCELLED	2026-08-13 23:46:10.382	\N	\N	2026-08-13 23:45:23.942	TICKET-cmsr2fibd0004vwqkxh7q8s0e-23	\N	f	2026-08-13 23:41:10.384	2026-08-13 23:45:23.944
cmsr5r5ti0008vwps0mwrz8cj	cmsr2fibd0004vwqkxh7q8s0e	cmsr5hznv0000vwpsaypawlju	9	1	SERVED	2026-08-13 06:54:27.604	2026-08-13 06:49:42.599	2026-08-13 06:49:47.186	\N	TICKET-cmsr2fibd0004vwqkxh7q8s0e-9	\N	f	2026-08-13 06:49:27.606	2026-08-13 06:49:47.188
cmss714ci000jvwm0l8vs3go5	cmsr2fibd0004vwqkxh7q8s0e	cmsr5hznv0000vwpsaypawlju	25	2	SERVED	2026-08-14 00:22:58.049	2026-08-14 00:42:38.671	2026-08-14 00:42:57.741	\N	TICKET-cmsr2fibd0004vwqkxh7q8s0e-25	\N	f	2026-08-14 00:12:58.05	2026-08-14 00:42:57.743
cmsr63qt6000avwpsvqne8bi9	cmsr2fibd0004vwqkxh7q8s0e	cmsr5hznv0000vwpsaypawlju	10	1	SERVED	2026-08-13 07:04:14.682	2026-08-13 06:59:24.529	2026-08-13 07:08:33.922	\N	TICKET-cmsr2fibd0004vwqkxh7q8s0e-10	\N	f	2026-08-13 06:59:14.683	2026-08-13 07:08:33.923
cmsr6fshe000cvwps9e2uf1ci	cmsr2fibd0004vwqkxh7q8s0e	cmsr5hznv0000vwpsaypawlju	11	1	SERVED	2026-08-13 07:13:36.721	2026-08-13 07:17:48.985	2026-08-13 07:18:11.054	\N	TICKET-cmsr2fibd0004vwqkxh7q8s0e-11	\N	f	2026-08-13 07:08:36.722	2026-08-13 07:18:11.056
cmsr6s8l7000evwpsqr8hvh1f	cmsr2fibd0004vwqkxh7q8s0e	cmsr5hznv0000vwpsaypawlju	12	1	SERVED	2026-08-13 07:23:17.466	2026-08-13 07:24:12.41	2026-08-13 07:25:10.741	\N	TICKET-cmsr2fibd0004vwqkxh7q8s0e-12	\N	f	2026-08-13 07:18:17.467	2026-08-13 07:25:10.743
cmss7605t000pvwm0y4a5e9sx	cmsr2fibd0004vwqkxh7q8s0e	cmsr2hrab0005vwqk3po1d5u3	26	3	SERVED	2026-08-14 00:31:45.903	2026-08-14 00:42:53.077	2026-08-14 00:42:56.817	\N	TICKET-cmsr2fibd0004vwqkxh7q8s0e-26	2026-08-14 00:42:38.69	f	2026-08-14 00:16:45.905	2026-08-14 00:42:56.819
cmss62yds000fvwm0v7kepbn7	cmsr2fibd0004vwqkxh7q8s0e	cmss10f8a000avwlokx3134d3	24	3	SERVED	2026-08-14 00:51:18.069	2026-08-14 00:43:01.021	2026-08-14 00:43:22.756	\N	TICKET-cmsr2fibd0004vwqkxh7q8s0e-24	2026-08-14 00:42:38.694	f	2026-08-13 23:46:24.017	2026-08-14 00:43:22.758
cmsr717e8000gvwpsgb5b2k19	cmsr2fibd0004vwqkxh7q8s0e	cmsr5hznv0000vwpsaypawlju	13	1	SERVED	2026-08-13 07:30:15.823	2026-08-13 07:25:26.002	2026-08-13 07:26:02.985	\N	TICKET-cmsr2fibd0004vwqkxh7q8s0e-13	\N	f	2026-08-13 07:25:15.824	2026-08-13 07:26:02.986
cmsr72bsd000ivwps4hwylpso	cmsr2fibd0004vwqkxh7q8s0e	cmsr5hznv0000vwpsaypawlju	14	1	SERVED	2026-08-13 07:31:08.172	2026-08-13 07:26:16.058	2026-08-13 08:22:21.424	\N	TICKET-cmsr2fibd0004vwqkxh7q8s0e-14	\N	f	2026-08-13 07:26:08.174	2026-08-13 08:22:21.425
cmsr92w5b000kvwpskuitc6l0	cmsr2fibd0004vwqkxh7q8s0e	cmsr5hznv0000vwpsaypawlju	15	1	SERVED	2026-08-13 08:27:33.79	2026-08-13 08:23:20.796	2026-08-13 08:37:27.071	\N	TICKET-cmsr2fibd0004vwqkxh7q8s0e-15	\N	f	2026-08-13 08:22:33.791	2026-08-13 08:37:27.072
cmsr9miuq000mvwps429zu80d	cmsr2fibd0004vwqkxh7q8s0e	cmsr5hznv0000vwpsaypawlju	16	1	SERVED	2026-08-13 08:42:49.68	2026-08-13 08:38:03.634	2026-08-13 08:38:15.613	\N	TICKET-cmsr2fibd0004vwqkxh7q8s0e-16	\N	f	2026-08-13 08:37:49.682	2026-08-13 08:38:15.614
cmsr9nisq000ovwpsy67rfgry	cmsr2fibd0004vwqkxh7q8s0e	cmsr5hznv0000vwpsaypawlju	17	1	SERVED	2026-08-13 08:43:36.265	2026-08-13 08:39:23.374	2026-08-13 08:42:57.367	\N	TICKET-cmsr2fibd0004vwqkxh7q8s0e-17	\N	f	2026-08-13 08:38:36.266	2026-08-13 08:42:57.368
cmsralgiw000qvwpswwk6qttr	cmsr2fibd0004vwqkxh7q8s0e	cmsr5hznv0000vwpsaypawlju	18	1	SERVED	2026-08-13 09:09:59.623	2026-08-13 10:31:56.867	2026-08-13 10:32:03.826	\N	TICKET-cmsr2fibd0004vwqkxh7q8s0e-18	\N	f	2026-08-13 09:04:59.625	2026-08-13 10:32:03.827
cmsrfqfta0005vwfgz97xiy5l	cmsr2fibd0004vwqkxh7q8s0e	cmsr5hznv0000vwpsaypawlju	19	1	SERVED	2026-08-13 11:33:50.053	2026-08-13 11:33:10.401	2026-08-13 11:33:41.505	\N	TICKET-cmsr2fibd0004vwqkxh7q8s0e-19	\N	f	2026-08-13 11:28:50.062	2026-08-13 11:33:41.506
cmsrfydmm0009vwfgkg746bo3	cmsr2fibd0004vwqkxh7q8s0e	cmsr5hznv0000vwpsaypawlju	20	1	SERVED	2026-08-13 11:40:00.473	2026-08-13 11:36:35.724	2026-08-13 11:36:37.195	\N	TICKET-cmsr2fibd0004vwqkxh7q8s0e-20	\N	f	2026-08-13 11:35:00.478	2026-08-13 11:36:37.197
\.


--
-- TOC entry 4908 (class 0 OID 32881)
-- Dependencies: 218
-- Data for Name: transactions; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.transactions (id, wallet_id, type, amount, description, reference, status, metadata, created_at, updated_at) FROM stdin;
cmsrfiils0001vwfgfif0upk8	cmsr5hzo20002vwps0wovajl4	DEPOSIT	5000	Dépôt via MVola	\N	SUCCESS	{"operator": "MVola", "timestamp": "2026-08-13T11:22:40.425Z"}	2026-08-13 11:22:40.427	2026-08-13 11:22:40.427
cmsrfj7lh0003vwfgrpnwhwaw	cmsr5hzo20002vwps0wovajl4	DEPOSIT	10000	Dépôt via MVola	\N	SUCCESS	{"operator": "MVola", "timestamp": "2026-08-13T11:23:12.820Z"}	2026-08-13 11:23:12.822	2026-08-13 11:23:12.822
cmsrfqftd0007vwfggpeh20my	cmsr5hzo20002vwps0wovajl4	PAYMENT	2000	Paiement du ticket 19 — Banque Madagascar	\N	SUCCESS	{"queueId": "cmsr2fibd0004vwqkxh7q8s0e", "ticketId": "cmsrfqfta0005vwfgz97xiy5l", "serviceName": "Banque Madagascar"}	2026-08-13 11:28:50.065	2026-08-13 11:28:50.065
cmsrfydmp000bvwfgo2uq3fy0	cmsr5hzo20002vwps0wovajl4	PAYMENT	2000	Paiement du ticket 20 — Banque Madagascar	\N	SUCCESS	{"queueId": "cmsr2fibd0004vwqkxh7q8s0e", "ticketId": "cmsrfydmm0009vwfgkg746bo3", "serviceName": "Banque Madagascar"}	2026-08-13 11:35:00.481	2026-08-13 11:35:00.481
cmsrh1t73000dvwfgrj3d94uk	cmsr5hzo20002vwps0wovajl4	DEPOSIT	5000	Dépôt via MVola	\N	SUCCESS	{"operator": "MVola", "timestamp": "2026-08-13T12:05:40.228Z"}	2026-08-13 12:05:40.236	2026-08-13 12:05:40.236
cmsri6nn40009vwf8t3oc4tza	cmsr5hzo20002vwps0wovajl4	PAYMENT	4000	Paiement du ticket 1 — BMOI Majunga	\N	SUCCESS	{"queueId": "cmsri54is0005vwf8pbefd7of", "ticketId": "cmsri6nmx0007vwf87x5b4edq", "serviceName": "BMOI Majunga"}	2026-08-13 12:37:25.936	2026-08-13 12:37:25.936
cmsrzfe9j000bvwf8jxfxnnrb	cmsr2hrag0007vwqkvi02k7lr	DEPOSIT	5000	Dépôt via MVola	\N	SUCCESS	{"operator": "MVola", "timestamp": "2026-08-13T20:40:07.149Z"}	2026-08-13 20:40:07.153	2026-08-13 20:40:07.153
cmsrzfhbf000fvwf8yrktld94	cmsr2hrag0007vwqkvi02k7lr	PAYMENT	4000	Paiement du ticket 2 — BMOI Majunga	\N	SUCCESS	{"queueId": "cmsri54is0005vwf8pbefd7of", "ticketId": "cmsrzfhbc000dvwf8lirs2cl2", "serviceName": "BMOI Majunga"}	2026-08-13 20:40:11.116	2026-08-13 20:40:11.116
cmsrzw2gf000hvwf85ax1jcx3	cmsr2hrag0007vwqkvi02k7lr	DEPOSIT	10000	Dépôt via MVola	\N	SUCCESS	{"operator": "MVola", "timestamp": "2026-08-13T20:53:05.005Z"}	2026-08-13 20:53:05.007	2026-08-13 20:53:05.007
cmsrzw6oe000lvwf84kdz5isn	cmsr2hrag0007vwqkvi02k7lr	PAYMENT	4000	Paiement du ticket 3 — BMOI Majunga	\N	SUCCESS	{"queueId": "cmsri54is0005vwf8pbefd7of", "ticketId": "cmsrzw6ob000jvwf8rx7eu21p", "serviceName": "BMOI Majunga"}	2026-08-13 20:53:10.478	2026-08-13 20:53:10.478
cmss0ssuz0001vwloq6en5cc8	cmsr2hrag0007vwqkvi02k7lr	PAYMENT	4000	Ticket Guichet 2 — BMOI Majunga	\N	SUCCESS	{"timestamp": "2026-08-13T21:18:32.203Z", "description": "Ticket Guichet 2 — BMOI Majunga", "paymentType": "WALLET"}	2026-08-13 21:18:32.205	2026-08-13 21:18:32.205
cmss0tvxr0005vwlo58hf21cf	cmsr2hrag0007vwqkvi02k7lr	DEPOSIT	1000	Dépôt via MVola	\N	SUCCESS	{"operator": "MVola", "timestamp": "2026-08-13T21:19:22.862Z"}	2026-08-13 21:19:22.863	2026-08-13 21:19:22.863
cmss0tzdt0007vwloehvl4fb4	cmsr2hrag0007vwqkvi02k7lr	PAYMENT	4000	Ticket Guichet 2 — BMOI Majunga	\N	SUCCESS	{"timestamp": "2026-08-13T21:19:27.328Z", "description": "Ticket Guichet 2 — BMOI Majunga", "paymentType": "WALLET"}	2026-08-13 21:19:27.329	2026-08-13 21:19:27.329
cmss2rpwm0001vwa462v2snfg	cmss10f8d000cvwloktpwcerr	DEPOSIT	5000	Dépôt via MVola	\N	SUCCESS	{"operator": "MVola", "timestamp": "2026-08-13T22:13:40.964Z"}	2026-08-13 22:13:40.966	2026-08-13 22:13:40.966
cmss2rt9x0003vwa4yohai7a7	cmss10f8d000cvwloktpwcerr	PAYMENT	2000	Ticket File public — Banque Madagascar	\N	SUCCESS	{"timestamp": "2026-08-13T22:13:45.331Z", "description": "Ticket File public — Banque Madagascar", "paymentType": "WALLET"}	2026-08-13 22:13:45.333	2026-08-13 22:13:45.333
cmss5gv8u0001vwm00rm6m97b	cmss10f8d000cvwloktpwcerr	PAYMENT	2000	Ticket File public — Banque Madagascar	\N	SUCCESS	{"timestamp": "2026-08-13T23:29:13.506Z", "description": "Ticket File public — Banque Madagascar", "paymentType": "WALLET"}	2026-08-13 23:29:13.516	2026-08-13 23:29:13.516
cmss5w2310005vwm06feq8f1b	cmss10f8d000cvwloktpwcerr	DEPOSIT	1000	Dépôt via MVola	\N	SUCCESS	{"operator": "MVola", "timestamp": "2026-08-13T23:41:02.219Z"}	2026-08-13 23:41:02.221	2026-08-13 23:41:02.221
cmss5w8bm0007vwm0adizgkwe	cmss10f8d000cvwloktpwcerr	PAYMENT	2000	Ticket File public — Banque Madagascar	\N	SUCCESS	{"timestamp": "2026-08-13T23:41:10.304Z", "description": "Ticket File public — Banque Madagascar", "paymentType": "WALLET"}	2026-08-13 23:41:10.306	2026-08-13 23:41:10.306
cmss62vxn000bvwm0akkqs38g	cmss10f8d000cvwloktpwcerr	DEPOSIT	5000	Dépôt via MVola	\N	SUCCESS	{"operator": "MVola", "timestamp": "2026-08-13T23:46:20.841Z"}	2026-08-13 23:46:20.843	2026-08-13 23:46:20.843
cmss62ycp000dvwm0k0tbatxy	cmss10f8d000cvwloktpwcerr	PAYMENT	2000	Ticket File public — Banque Madagascar	\N	SUCCESS	{"timestamp": "2026-08-13T23:46:23.974Z", "description": "Ticket File public — Banque Madagascar", "paymentType": "WALLET"}	2026-08-13 23:46:23.977	2026-08-13 23:46:23.977
cmss714bd000hvwm0gxhuim3a	cmsr5hzo20002vwps0wovajl4	PAYMENT	2000	Ticket File public — Banque Madagascar	\N	SUCCESS	{"timestamp": "2026-08-14T00:12:58.007Z", "description": "Ticket File public — Banque Madagascar", "paymentType": "WALLET"}	2026-08-14 00:12:58.009	2026-08-14 00:12:58.009
cmss75uog000lvwm0frgzfc06	cmsr2hrag0007vwqkvi02k7lr	DEPOSIT	5000	Dépôt via MVola	\N	SUCCESS	{"operator": "MVola", "timestamp": "2026-08-14T00:16:38.798Z"}	2026-08-14 00:16:38.8	2026-08-14 00:16:38.8
cmss7604o000nvwm0rekssr3q	cmsr2hrag0007vwqkvi02k7lr	PAYMENT	2000	Ticket File public — Banque Madagascar	\N	SUCCESS	{"timestamp": "2026-08-14T00:16:45.861Z", "description": "Ticket File public — Banque Madagascar", "paymentType": "WALLET"}	2026-08-14 00:16:45.863	2026-08-14 00:16:45.863
\.


--
-- TOC entry 4906 (class 0 OID 32861)
-- Dependencies: 216
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.users (id, first_name, last_name, phone, password_hash, email, role, is_active, is_verified, otp_code, otp_expires_at, last_login, refresh_token, created_at, updated_at) FROM stdin;
cmsr5hznv0000vwpsaypawlju	Jade	Ralaivao 	0385555555	$2b$10$2p0YdZX1JZccnBPSdWPUoeTQTKOCNrjhgTLUFVsN52CnNbmpMqH26	\N	CLIENT	t	f	\N	\N	2026-08-14 00:12:38.092	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJjbXNyNWh6bnYwMDAwdndwc2F5cGF3bGp1IiwicGhvbmUiOiIwMzg1NTU1NTU1IiwiaWF0IjoxNzg2NjY2MzU4LCJleHAiOjE3ODkyNTgzNTh9.GSb_SG167gxgmQDGFBO9CNaYEhej503ORn4lx0ciJnA	2026-08-13 06:42:19.714	2026-08-14 00:12:38.128
cmsrhzuuz0000vwf8x2x6dzoz	Chanq	Fu	0342222222	$2b$10$/t.IdQdsAZzeaIw6uJbzaeRoCqgdEjxF7gqZDzo9Ma31asRKIsyA.	\N	AGENT	t	t	\N	\N	2026-08-14 00:15:25.193	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJjbXNyaHp1dXowMDAwdndmOHgyeDZkem96IiwicGhvbmUiOiIwMzQyMjIyMjIyIiwiaWF0IjoxNzg2NjY2NTI1LCJleHAiOjE3ODkyNTg1MjV9.4D5OM5K_cgQwlep-DeEycdss5A5ZjrfY9U6q89iwTrw	2026-08-13 12:32:08.699	2026-08-14 00:15:25.227
cmsr2hrab0005vwqk3po1d5u3	Mota	mota	0384444444	$2b$10$ELMdeoEcz0JJYMkGOcn5WeF5JEkEiRYQ2MqbxOQbwlejbU0IiM1A2	\N	CLIENT	t	f	\N	\N	2026-08-14 00:16:20.012	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJjbXNyMmhyYWIwMDA1dndxazNwbzFkNXUzIiwicGhvbmUiOiIwMzg0NDQ0NDQ0IiwiaWF0IjoxNzg2NjY2NTgwLCJleHAiOjE3ODkyNTg1ODB9.eEePbc9yOpOg9tC8seSdx_QHtR2OWW-FuMX9e52g_pA	2026-08-13 05:18:10.019	2026-08-14 00:16:20.047
cmss10f8a000avwlokx3134d3	Loulou	Raliderson	0386666666	$2b$10$YxWf0rjbOYnW0gFvAAJGaeFfbr0e0mbFYlGPJc2FQSTUwPGKg3PTa	\N	CLIENT	t	f	\N	\N	2026-08-14 00:18:30.433	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJjbXNzMTBmOGEwMDBhdndsb2t4MzEzNGQzIiwicGhvbmUiOiIwMzg2NjY2NjY2IiwiaWF0IjoxNzg2NjY2NzEwLCJleHAiOjE3ODkyNTg3MTB9.Um64tmOAu93Z2KX_ON2SBUquHeWkhbVrmMmdr-dlOEg	2026-08-13 21:24:27.802	2026-08-14 00:18:30.469
cmsr2cnlo0000vwy09ppt2tys	Admin	QueuePay	0340000000	$2b$10$K9f3zqnctkuWNxvuGXPhgeP/5UfbSZKWgwHZojftCiezgavvUmXhm	\N	ADMIN	t	t	\N	\N	2026-08-14 00:43:37.799	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJjbXNyMmNubG8wMDAwdnd5MDlwcHQydHlzIiwicGhvbmUiOiIwMzQwMDAwMDAwIiwiaWF0IjoxNzg2NjY4MjE3LCJleHAiOjE3ODkyNjAyMTd9.s7u-yjj1sR-VM8oOERNCqviaZRgHX9Pa1b93GQBYXAU	2026-08-13 05:14:11.964	2026-08-14 00:43:37.807
cmsr2ed530000vwqk4j562uwb	Tiffany	Maharo	0341111111	$2b$10$Mhl9bNs4DibEXn8nIQH/lORCK7M9Gv6er2hplPA4DZi4SZH6d6BY2	\N	AGENT	t	t	\N	\N	2026-08-13 23:51:40.107	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJjbXNyMmVkNTMwMDAwdndxazRqNTYydXdiIiwicGhvbmUiOiIwMzQxMTExMTExIiwiaWF0IjoxNzg2NjY1MTAwLCJleHAiOjE3ODkyNTcxMDB9.CHQTyDQYuvYUOQjZuWmpyamT1UxEV444KeQ-FuaLH44	2026-08-13 05:15:31.72	2026-08-13 23:51:40.145
\.


--
-- TOC entry 4907 (class 0 OID 32872)
-- Dependencies: 217
-- Data for Name: wallets; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.wallets (id, user_id, balance, created_at, updated_at) FROM stdin;
cmss10f8d000cvwloktpwcerr	cmss10f8a000avwlokx3134d3	3000	2026-08-13 21:24:27.805	2026-08-13 23:46:23.977
cmsr5hzo20002vwps0wovajl4	cmsr5hznv0000vwpsaypawlju	10000	2026-08-13 06:42:19.73	2026-08-14 00:12:58.009
cmsr2hrag0007vwqkvi02k7lr	cmsr2hrab0005vwqk3po1d5u3	3000	2026-08-13 05:18:10.023	2026-08-14 00:16:45.863
\.


--
-- TOC entry 4723 (class 2606 OID 32779)
-- Name: _prisma_migrations _prisma_migrations_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public._prisma_migrations
    ADD CONSTRAINT _prisma_migrations_pkey PRIMARY KEY (id);


--
-- TOC entry 4751 (class 2606 OID 41793)
-- Name: agents agents_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.agents
    ADD CONSTRAINT agents_pkey PRIMARY KEY (id);


--
-- TOC entry 4748 (class 2606 OID 32940)
-- Name: audit_logs audit_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT audit_logs_pkey PRIMARY KEY (id);


--
-- TOC entry 4745 (class 2606 OID 32932)
-- Name: notifications notifications_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_pkey PRIMARY KEY (id);


--
-- TOC entry 4738 (class 2606 OID 32912)
-- Name: queues queues_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.queues
    ADD CONSTRAINT queues_pkey PRIMARY KEY (id);


--
-- TOC entry 4736 (class 2606 OID 32899)
-- Name: services services_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.services
    ADD CONSTRAINT services_pkey PRIMARY KEY (id);


--
-- TOC entry 4740 (class 2606 OID 32923)
-- Name: tickets tickets_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tickets
    ADD CONSTRAINT tickets_pkey PRIMARY KEY (id);


--
-- TOC entry 4732 (class 2606 OID 32889)
-- Name: transactions transactions_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.transactions
    ADD CONSTRAINT transactions_pkey PRIMARY KEY (id);


--
-- TOC entry 4727 (class 2606 OID 32871)
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- TOC entry 4729 (class 2606 OID 32880)
-- Name: wallets wallets_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.wallets
    ADD CONSTRAINT wallets_pkey PRIMARY KEY (id);


--
-- TOC entry 4752 (class 1259 OID 41794)
-- Name: agents_user_id_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX agents_user_id_key ON public.agents USING btree (user_id);


--
-- TOC entry 4749 (class 1259 OID 32950)
-- Name: audit_logs_user_id_created_at_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX audit_logs_user_id_created_at_idx ON public.audit_logs USING btree (user_id, created_at);


--
-- TOC entry 4746 (class 1259 OID 32949)
-- Name: notifications_user_id_status_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX notifications_user_id_status_idx ON public.notifications USING btree (user_id, status);


--
-- TOC entry 4741 (class 1259 OID 32946)
-- Name: tickets_qr_code_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX tickets_qr_code_key ON public.tickets USING btree (qr_code);


--
-- TOC entry 4742 (class 1259 OID 32948)
-- Name: tickets_queue_id_ticket_number_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX tickets_queue_id_ticket_number_key ON public.tickets USING btree (queue_id, ticket_number);


--
-- TOC entry 4743 (class 1259 OID 32947)
-- Name: tickets_user_id_status_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX tickets_user_id_status_idx ON public.tickets USING btree (user_id, status);


--
-- TOC entry 4733 (class 1259 OID 32944)
-- Name: transactions_reference_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX transactions_reference_key ON public.transactions USING btree (reference);


--
-- TOC entry 4734 (class 1259 OID 32945)
-- Name: transactions_wallet_id_created_at_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX transactions_wallet_id_created_at_idx ON public.transactions USING btree (wallet_id, created_at);


--
-- TOC entry 4724 (class 1259 OID 32942)
-- Name: users_email_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX users_email_key ON public.users USING btree (email);


--
-- TOC entry 4725 (class 1259 OID 32941)
-- Name: users_phone_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX users_phone_key ON public.users USING btree (phone);


--
-- TOC entry 4730 (class 1259 OID 32943)
-- Name: wallets_user_id_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX wallets_user_id_key ON public.wallets USING btree (user_id);


--
-- TOC entry 4761 (class 2606 OID 41800)
-- Name: agents agents_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.agents
    ADD CONSTRAINT agents_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- TOC entry 4760 (class 2606 OID 32981)
-- Name: audit_logs audit_logs_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT audit_logs_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- TOC entry 4759 (class 2606 OID 32976)
-- Name: notifications notifications_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- TOC entry 4755 (class 2606 OID 41795)
-- Name: queues queues_agent_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.queues
    ADD CONSTRAINT queues_agent_id_fkey FOREIGN KEY (agent_id) REFERENCES public.agents(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- TOC entry 4756 (class 2606 OID 32961)
-- Name: queues queues_service_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.queues
    ADD CONSTRAINT queues_service_id_fkey FOREIGN KEY (service_id) REFERENCES public.services(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- TOC entry 4757 (class 2606 OID 32966)
-- Name: tickets tickets_queue_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tickets
    ADD CONSTRAINT tickets_queue_id_fkey FOREIGN KEY (queue_id) REFERENCES public.queues(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- TOC entry 4758 (class 2606 OID 32971)
-- Name: tickets tickets_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tickets
    ADD CONSTRAINT tickets_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- TOC entry 4754 (class 2606 OID 32956)
-- Name: transactions transactions_wallet_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.transactions
    ADD CONSTRAINT transactions_wallet_id_fkey FOREIGN KEY (wallet_id) REFERENCES public.wallets(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- TOC entry 4753 (class 2606 OID 32951)
-- Name: wallets wallets_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.wallets
    ADD CONSTRAINT wallets_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


-- Completed on 2026-08-14 03:49:54

--
-- PostgreSQL database dump complete
--

