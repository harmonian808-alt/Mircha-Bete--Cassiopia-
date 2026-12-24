--
-- PostgreSQL database dump
--

\restrict FtBCyIk8d8eYfvC959dxYd0A5Toc80pUQFqnAG4cOE48WDMn0X9G203rbnu1Pqx

-- Dumped from database version 16.16 (Ubuntu 16.16-0ubuntu0.24.04.1)
-- Dumped by pg_dump version 16.16 (Ubuntu 16.16-0ubuntu0.24.04.1)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: alembic_version; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.alembic_version (
    version_num character varying(32) NOT NULL
);


--
-- Name: area_aliases; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.area_aliases (
    alias text NOT NULL,
    area text NOT NULL
);


--
-- Name: areas; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.areas (
    name text NOT NULL
);


--
-- Name: dataset_snapshots; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.dataset_snapshots (
    id uuid NOT NULL,
    source_code text NOT NULL,
    captured_at timestamp with time zone NOT NULL,
    version text NOT NULL,
    status text NOT NULL,
    CONSTRAINT dataset_snapshots_status_check CHECK ((status = ANY (ARRAY['collected'::text, 'unavailable'::text])))
);


--
-- Name: listing_observations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.listing_observations (
    listing_id uuid NOT NULL,
    snapshot_id uuid NOT NULL,
    price_amount numeric(16,2),
    currency text,
    price_period text NOT NULL,
    CONSTRAINT listing_observations_currency_check CHECK ((currency = ANY (ARRAY['ETB'::text, 'USD'::text]))),
    CONSTRAINT listing_observations_price_amount_check CHECK ((price_amount > (0)::numeric)),
    CONSTRAINT listing_observations_price_period_check CHECK ((price_period = ANY (ARRAY['monthly'::text, 'unknown'::text])))
);


--
-- Name: listings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.listings (
    id uuid NOT NULL,
    source_code text NOT NULL,
    source_url text NOT NULL,
    area text,
    original_area text,
    property_type text,
    bedrooms smallint,
    size_m2 numeric(12,2),
    posted_at timestamp with time zone,
    confidence numeric(4,3) NOT NULL,
    verification_method text NOT NULL,
    review_status text NOT NULL,
    bathrooms smallint,
    description text,
    photo_url text,
    CONSTRAINT listings_bedrooms_check CHECK (((bedrooms >= 0) AND (bedrooms <= 30))),
    CONSTRAINT listings_confidence_check CHECK (((confidence >= (0)::numeric) AND (confidence <= (1)::numeric))),
    CONSTRAINT listings_property_type_check CHECK ((property_type = ANY (ARRAY['house'::text, 'apartment'::text]))),
    CONSTRAINT listings_review_status_check CHECK ((review_status = ANY (ARRAY['eligible'::text, 'review'::text, 'excluded'::text]))),
    CONSTRAINT listings_size_m2_check CHECK ((size_m2 > (0)::numeric)),
    CONSTRAINT listings_verification_method_check CHECK ((verification_method = ANY (ARRAY['public_html'::text, 'search_index'::text, 'manual'::text])))
);


--
-- Name: current_listings; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.current_listings AS
 SELECT DISTINCT ON (l.id) l.id,
    l.source_code,
    l.source_url,
    l.area,
    l.original_area,
    l.property_type,
    l.bedrooms,
    l.size_m2,
    l.posted_at,
    l.confidence,
    l.verification_method,
    l.review_status,
    o.price_amount,
    o.currency,
    o.price_period,
    s.captured_at,
    s.version AS snapshot_version
   FROM ((public.listings l
     JOIN public.listing_observations o ON ((o.listing_id = l.id)))
     JOIN public.dataset_snapshots s ON ((s.id = o.snapshot_id)))
  WHERE (s.status = 'collected'::text)
  ORDER BY l.id, s.captured_at DESC, s.id DESC;


--
-- Name: duplicate_decisions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.duplicate_decisions (
    candidate_id uuid NOT NULL,
    canonical_id uuid NOT NULL,
    decision text NOT NULL,
    reason text NOT NULL,
    reviewed_at timestamp with time zone,
    CONSTRAINT duplicate_decisions_check CHECK ((candidate_id <> canonical_id)),
    CONSTRAINT duplicate_decisions_decision_check CHECK ((decision = ANY (ARRAY['candidate'::text, 'duplicate'::text, 'distinct'::text]))),
    CONSTRAINT duplicate_decisions_reason_check CHECK ((reason = ANY (ARRAY['matching_attributes'::text, 'manual_review'::text])))
);


--
-- Name: comparable_listings; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.comparable_listings AS
 SELECT id,
    source_code,
    source_url,
    area,
    original_area,
    property_type,
    bedrooms,
    size_m2,
    posted_at,
    confidence,
    verification_method,
    review_status,
    price_amount,
    currency,
    price_period,
    captured_at,
    snapshot_version
   FROM public.current_listings c
  WHERE ((review_status = 'eligible'::text) AND (price_period = 'monthly'::text) AND (currency IS NOT NULL) AND (price_amount IS NOT NULL) AND (area IS NOT NULL) AND (bedrooms IS NOT NULL) AND (property_type IS NOT NULL) AND (NOT (EXISTS ( SELECT 1
           FROM public.duplicate_decisions d
          WHERE ((d.candidate_id = c.id) AND (d.decision = ANY (ARRAY['candidate'::text, 'duplicate'::text])))))));


--
-- Name: sources; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.sources (
    code text NOT NULL,
    name text NOT NULL,
    homepage text NOT NULL,
    kind text NOT NULL,
    CONSTRAINT sources_kind_check CHECK ((kind = ANY (ARRAY['website'::text, 'telegram'::text])))
);


--
-- Data for Name: alembic_version; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.alembic_version (version_num) FROM stdin;
0001_schema
\.


--
-- Data for Name: area_aliases; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.area_aliases (alias, area) FROM stdin;
Bole	Bole
ቦሌ	Bole
Ayat	Ayat
አያት	Ayat
CMC	CMC
ሲኤምሲ	CMC
Kazanchis	Kazanchis
Kazan­chis	Kazanchis
ካዛንቺስ	Kazanchis
Sarbet	Sarbet
Saar Bet	Sarbet
ሳርቤት	Sarbet
Akaki	Akaki
አቃቂ	Akaki
Jemo	Jemo
ጀሞ	Jemo
Lafto	Lafto
ላፍቶ	Lafto
Kera	Kera
ቄራ	Kera
Meskelflower	Meskelflower
Meskel Flower	Meskelflower
Megenagna	Megenagna
መገናኛ	Megenagna
Gerji	Gerji
ገርጂ	Gerji
Summit	Summit
Lebu	Lebu
ለቡ	Lebu
Kirkos	Kirkos
ቂርቆስ	Kirkos
4 Kilo	4 Kilo
4 kilo	4 Kilo
4 ኪሎ	4 Kilo
Arat Kilo	Arat Kilo
4 Arat Kilo	Arat Kilo
አራት ኪሎ	Arat Kilo
Piassa	Piassa
Gurd Shola	Gurd Shola
Hana Mariyam	Hana Mariyam
ሃና ማሪያም	Hana Mariyam
At 22	At 22
Bole Wollo Sefer	Bole Wollo Sefer
Semit CMC	CMC
Figa Mebrat	Figa
Figa	Figa
Summit 20 Meter	Summit
22 / Adey Abeba Stadium	22 / Adey Abeba Stadium
Bole Bulbula	Bole Bulbula
CMC Tsehay Real Estate	CMC
Summit Feyel Bet	Summit
Bole Dembel	Bole Dembel
Bole Medhanialem	Bole Medhanialem
Kore Square	Kore Square
Sefera Garment	Sefera Garment
Bole Matemia	Bole Matemia
Abem / Yetebaberut	Abem / Yetebaberut
Haile Garment	Haile Garment
Ayat 49	Ayat
Wesen	Wesen
Koye Fiche	Koye Fiche
Jemo 1	Jemo
German Square	German Square
Akaki Kality	Akaki
Zenebe Work	Zenebe Work
Bole Arabsa	Bole Arabsa
Welo Sefer	Welo Sefer
Bihere Tsige	Bihere Tsige
Tor Hailoch	Tor Hailoch
6 Kilo	6 Kilo
Lideta	Lideta
Lemikura	Lemi Kura
Lemi Kura	Lemi Kura
Arada	Arada
Mesalemiya	Mesalemiya
Kotebe	Kotebe
Nifas Silk-Lafto	Nifas Silk-Lafto
Hayat	Hayat
\.


--
-- Data for Name: areas; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.areas (name) FROM stdin;
Bole
Ayat
CMC
Kazanchis
Sarbet
Akaki
Jemo
Lafto
Kera
Meskelflower
Megenagna
Gerji
Summit
Lebu
Kirkos
4 Kilo
Arat Kilo
Piassa
Gurd Shola
Hana Mariyam
At 22
Bole Wollo Sefer
Figa
22 / Adey Abeba Stadium
Bole Bulbula
Bole Dembel
Bole Medhanialem
Kore Square
Sefera Garment
Bole Matemia
Abem / Yetebaberut
Haile Garment
Wesen
Koye Fiche
German Square
Zenebe Work
Bole Arabsa
Welo Sefer
Bihere Tsige
Tor Hailoch
6 Kilo
Lideta
Lemi Kura
Arada
Mesalemiya
Kotebe
Nifas Silk-Lafto
Hayat
\.


--
-- Data for Name: dataset_snapshots; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.dataset_snapshots (id, source_code, captured_at, version, status) FROM stdin;
4fa9417a-87dd-587d-98e3-a5af4f7189d3	epc	2026-12-24 18:33:36.960661+00	epc-2026-12-24T18:33:36.960661+00:00	collected
1798bdc3-5381-539e-a9f0-acca4bb63710	kirayaddis	2026-12-24 18:24:52.042+00	kirayaddis-2026-12-24T18:24:52.042Z	collected
a65b9bdc-5e16-54d2-9509-5c40b5f098f1	kirayaddis	2026-12-24 18:24:52.061+00	kirayaddis-2026-12-24T18:24:52.061Z	collected
ce642917-6138-5653-826b-1e23744cf355	kirayaddis	2026-12-24 18:24:52.062+00	kirayaddis-2026-12-24T18:24:52.062Z	collected
f50f2cf2-bf47-5adc-886b-2f8bbfb33fdd	betdelala	2026-12-24 19:00:19.490446+00	betdelala-2026-12-24T19:00:19.490446+00:00	collected
ed618766-3d38-54ab-9d25-35160f7570fa	yourdelala	2026-12-24 19:00:19.490446+00	yourdelala-2026-12-24T19:00:19.490446+00:00	collected
d9469ce0-6257-51ca-8c10-c2be3591e2ed	epc	2026-12-24 18:39:10.077021+00	epc-2026-12-24T18:39:10.077021+00:00	collected
335e820c-99ee-56a4-be6d-632aef774fec	epc	2026-12-24 18:42:21.986789+00	epc-2026-12-24T18:42:21.986789+00:00	collected
8a4abbcb-2f4e-57a9-8751-b85780b629bd	epc	2026-12-24 18:43:32.551542+00	epc-2026-12-24T18:43:32.551542+00:00	collected
ea4824ec-5e80-504a-8943-ae8da87d53a7	epc	2026-12-24 18:44:56.206733+00	epc-2026-12-24T18:44:56.206733+00:00	collected
8fd5a7ae-4fd2-5895-8cdc-a2f471f1ace8	epc	2026-12-24 18:46:07.988616+00	epc-2026-12-24T18:46:07.988616+00:00	collected
8a57d6f2-b28d-59a0-82e3-1a81f1fca059	kiray	2026-12-24 00:00:00+00	team-2026-12-24-kiray	collected
6b9eabec-bb2f-5dbf-8410-17ef90258b2c	addishomes	2026-12-24 00:00:00+00	team-2026-12-24-addishomes	collected
78b0d429-4a0b-559c-9932-132c5b96465a	kirayaddis_tg	2026-12-24 00:00:00+00	team-2026-12-24-kirayaddis_tg	collected
14eb845f-1f6d-5688-ac44-98fa4512497a	betdelala	2026-12-24 00:00:00+00	team-2026-12-24-betdelala	collected
\.


--
-- Data for Name: duplicate_decisions; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.duplicate_decisions (candidate_id, canonical_id, decision, reason, reviewed_at) FROM stdin;
6881b186-7f7f-538e-9424-70b5a7d79bd8	82e35a95-33b5-5267-bc6b-487c42c43bfe	candidate	matching_attributes	\N
5431f01d-1689-5d96-98c3-b9cb1a991953	08bbacdb-ccd0-5d31-b400-72f981ae575a	candidate	matching_attributes	\N
389b9c0c-663f-502b-aed3-927c61707bd0	33180c36-be4d-5452-8376-edaf35a702dd	candidate	matching_attributes	\N
c247d70a-d1be-5329-b331-18b6961da08b	c1eb174d-256d-598a-94c2-e81bef5f1fac	candidate	matching_attributes	\N
7aa8a778-11a4-502f-b4ce-a74753d71f68	c269a023-da53-5451-a565-9bcec5b5fbe9	candidate	matching_attributes	\N
ce90a033-54ea-53ca-ab06-e74d296f77a4	6873442e-8f6c-5ea4-a0ba-d20976a9fd2a	candidate	matching_attributes	\N
be71645f-ea6e-5d9d-8e81-3e0eb113b16c	6873442e-8f6c-5ea4-a0ba-d20976a9fd2a	candidate	matching_attributes	\N
00b25b47-9db8-57a2-89f0-5ad89dd6b27a	2e7b6b37-8a8a-5c80-a8e3-477fa930004d	candidate	matching_attributes	\N
0f2c7ba7-f666-5e4b-8e2f-b8865b6c01bb	a89f7b89-6b95-5298-bde8-c7abd04cfcb1	candidate	matching_attributes	\N
c011807a-c035-554b-9f32-64c718186cff	a45176e5-fdf5-5f46-b2f4-ad6ae8c46698	candidate	matching_attributes	\N
d0f30099-fd16-562e-bdef-328906281061	8839bbb6-4d00-5d02-a6ed-1523e50a16cb	candidate	matching_attributes	\N
\.


--
-- Data for Name: listing_observations; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.listing_observations (listing_id, snapshot_id, price_amount, currency, price_period) FROM stdin;
6881b186-7f7f-538e-9424-70b5a7d79bd8	4fa9417a-87dd-587d-98e3-a5af4f7189d3	3600.00	USD	monthly
5431f01d-1689-5d96-98c3-b9cb1a991953	4fa9417a-87dd-587d-98e3-a5af4f7189d3	2000.00	USD	monthly
2f92d184-2a1c-577d-8447-94335abde8db	4fa9417a-87dd-587d-98e3-a5af4f7189d3	2000.00	USD	monthly
c5dc2855-9b78-53a7-9e1f-97a41dda35b9	4fa9417a-87dd-587d-98e3-a5af4f7189d3	900.00	USD	monthly
389b9c0c-663f-502b-aed3-927c61707bd0	4fa9417a-87dd-587d-98e3-a5af4f7189d3	3000.00	USD	monthly
b34608a0-845d-5f12-85b8-a473ed85e677	4fa9417a-87dd-587d-98e3-a5af4f7189d3	1600.00	USD	monthly
adc58d6c-a2db-506f-af2e-d685d0e9b004	4fa9417a-87dd-587d-98e3-a5af4f7189d3	3700.00	USD	monthly
e96951b6-a468-5a09-914f-70d7c03e93cc	4fa9417a-87dd-587d-98e3-a5af4f7189d3	3300.00	USD	monthly
e235cf96-2dc7-5398-9c63-001acfe2f098	4fa9417a-87dd-587d-98e3-a5af4f7189d3	3800.00	USD	monthly
48b4b4c6-6190-5f27-bef0-1ae28c86ad7a	4fa9417a-87dd-587d-98e3-a5af4f7189d3	1500.00	USD	monthly
11c043bd-2b12-5663-a773-01b4ca3d56b8	4fa9417a-87dd-587d-98e3-a5af4f7189d3	3200.00	USD	monthly
5d768cef-5c5e-56c0-87e4-e359188dcee6	4fa9417a-87dd-587d-98e3-a5af4f7189d3	2500.00	USD	monthly
ac9937f2-91cb-5c08-81b2-3b4327f29a2c	4fa9417a-87dd-587d-98e3-a5af4f7189d3	1500.00	USD	monthly
1d2da392-d85a-5ef9-99b2-8f5f74ec92ab	4fa9417a-87dd-587d-98e3-a5af4f7189d3	1800.00	USD	monthly
df0a751e-82c6-5a06-89ed-410bd0721db9	4fa9417a-87dd-587d-98e3-a5af4f7189d3	1700.00	USD	monthly
3c4304f5-1f04-57a3-a9dd-1c010da7b26e	4fa9417a-87dd-587d-98e3-a5af4f7189d3	4500.00	USD	monthly
32660eca-f6c7-5cf2-a613-e4694d4a0d52	4fa9417a-87dd-587d-98e3-a5af4f7189d3	3500.00	USD	monthly
33180c36-be4d-5452-8376-edaf35a702dd	4fa9417a-87dd-587d-98e3-a5af4f7189d3	3000.00	USD	monthly
c247d70a-d1be-5329-b331-18b6961da08b	4fa9417a-87dd-587d-98e3-a5af4f7189d3	2300.00	USD	monthly
7aa8a778-11a4-502f-b4ce-a74753d71f68	4fa9417a-87dd-587d-98e3-a5af4f7189d3	4200.00	USD	monthly
32293ace-d76a-5bd8-a92e-76b24396310e	1798bdc3-5381-539e-a9f0-acca4bb63710	45000.00	ETB	monthly
a324ae82-9f4d-578c-88b3-edc26bd7ca9f	a65b9bdc-5e16-54d2-9509-5c40b5f098f1	150000.00	ETB	monthly
89e1f722-3476-5ede-98e0-b8e54dc9089c	ce642917-6138-5653-826b-1e23744cf355	18000.00	ETB	monthly
801ef6e1-3264-5f2d-b685-0e54650cb6ba	f50f2cf2-bf47-5adc-886b-2f8bbfb33fdd	10000.00	ETB	monthly
13efc984-b1e4-5757-ab55-6d131bae4e6a	f50f2cf2-bf47-5adc-886b-2f8bbfb33fdd	55000.00	ETB	monthly
5e0961c2-181b-5709-95bc-a74c306d8cfa	f50f2cf2-bf47-5adc-886b-2f8bbfb33fdd	35000.00	ETB	monthly
5ac2c13d-a2ab-5a7a-8fc9-5cfd7efc8136	f50f2cf2-bf47-5adc-886b-2f8bbfb33fdd	55000.00	ETB	monthly
fe6ef415-8ac6-5481-a654-aa1445047425	f50f2cf2-bf47-5adc-886b-2f8bbfb33fdd	120000.00	ETB	monthly
61f1bf8d-bf12-5802-9243-98fa71b49365	f50f2cf2-bf47-5adc-886b-2f8bbfb33fdd	33000.00	ETB	monthly
76ddeab6-9091-5592-815d-9858c4fd9d9e	ed618766-3d38-54ab-9d25-35160f7570fa	\N	\N	unknown
74242d24-9ff6-5404-b834-fd26fe9f9a4a	ed618766-3d38-54ab-9d25-35160f7570fa	\N	\N	unknown
566e5702-9d70-5ce6-a004-73f68aa2864c	ed618766-3d38-54ab-9d25-35160f7570fa	\N	\N	unknown
c358019d-60bc-5b18-80fc-b9f486f701dd	ed618766-3d38-54ab-9d25-35160f7570fa	\N	\N	unknown
9f15be30-a588-50d0-b658-402d40e64293	ed618766-3d38-54ab-9d25-35160f7570fa	\N	\N	unknown
30e39652-9926-5816-912d-f13c12617d07	ed618766-3d38-54ab-9d25-35160f7570fa	\N	\N	unknown
b8b58167-9704-5ac9-9a13-06eb1fdc59a6	ed618766-3d38-54ab-9d25-35160f7570fa	\N	\N	unknown
2fc2498c-71d8-5d1a-b91c-76fc6b61a813	ed618766-3d38-54ab-9d25-35160f7570fa	\N	\N	unknown
6d9a0b2b-f20d-5c0d-abc5-2d7c19310aaa	ed618766-3d38-54ab-9d25-35160f7570fa	\N	\N	unknown
c8bbf3c3-d5b9-582f-b7e0-34931d59f805	ed618766-3d38-54ab-9d25-35160f7570fa	\N	\N	unknown
db950333-1420-5bb1-8589-c50ae6391541	ed618766-3d38-54ab-9d25-35160f7570fa	\N	\N	unknown
564deae3-9490-5784-9fe9-dd03cdb54cd5	ed618766-3d38-54ab-9d25-35160f7570fa	\N	\N	unknown
cf77d6d7-7dce-5235-b8fb-1d69c9b25e80	ed618766-3d38-54ab-9d25-35160f7570fa	\N	\N	unknown
4b24e5d0-2b5e-5854-8195-ec694f2d43ea	ed618766-3d38-54ab-9d25-35160f7570fa	\N	\N	unknown
d3f2aee6-fbe2-51e8-abfc-048bee40f39a	ed618766-3d38-54ab-9d25-35160f7570fa	\N	\N	monthly
a10dee07-9538-5c33-83d8-f5be4212d30a	ed618766-3d38-54ab-9d25-35160f7570fa	\N	\N	unknown
f53404d9-0614-533f-a499-5be6e3ad425c	ed618766-3d38-54ab-9d25-35160f7570fa	\N	\N	unknown
a6950a2d-d441-5888-a48c-2a2d363e27f2	ed618766-3d38-54ab-9d25-35160f7570fa	15000.00	ETB	unknown
a82cc12e-0c8f-5820-921d-7761a220e0ad	ed618766-3d38-54ab-9d25-35160f7570fa	\N	\N	unknown
50d1947d-7136-5dbd-bd1b-4403eed2c18c	ed618766-3d38-54ab-9d25-35160f7570fa	\N	\N	unknown
23e1ffc1-cff2-506e-9eb7-709bbec0da81	ed618766-3d38-54ab-9d25-35160f7570fa	32000.00	ETB	unknown
abffc318-9c5c-5604-9107-06bc00758b97	ed618766-3d38-54ab-9d25-35160f7570fa	\N	\N	unknown
00563cf3-c113-5ba0-899d-70bf4d6681c0	ed618766-3d38-54ab-9d25-35160f7570fa	\N	\N	unknown
f08124f7-913c-5291-b651-6f2a91698550	ed618766-3d38-54ab-9d25-35160f7570fa	\N	\N	unknown
3d12e8dd-eefc-598c-9251-d25700e63177	ed618766-3d38-54ab-9d25-35160f7570fa	\N	\N	unknown
7a8ae8aa-2dc1-528f-bdac-a9edb33daf1c	ed618766-3d38-54ab-9d25-35160f7570fa	\N	\N	unknown
aa92981e-cf73-5fba-a9b9-4d65a00fb56c	ed618766-3d38-54ab-9d25-35160f7570fa	\N	\N	unknown
8371a6f9-77c5-5fee-864d-5d143158e5ee	ed618766-3d38-54ab-9d25-35160f7570fa	\N	\N	unknown
106bd7bd-6898-590c-a3cd-b200d8f80880	ed618766-3d38-54ab-9d25-35160f7570fa	\N	\N	unknown
b179ca6d-48f5-5b71-ac7d-bb3458073e81	ed618766-3d38-54ab-9d25-35160f7570fa	\N	\N	unknown
ba287a86-4662-5611-8a19-412288f077cb	ed618766-3d38-54ab-9d25-35160f7570fa	\N	\N	unknown
b76beee2-7a33-5a0b-9aaa-85b1fbf00bef	ed618766-3d38-54ab-9d25-35160f7570fa	\N	\N	unknown
8891519c-9514-5357-924d-257143f948dc	ed618766-3d38-54ab-9d25-35160f7570fa	\N	\N	unknown
602e0248-d694-5cab-8492-78c6b8581f9d	ed618766-3d38-54ab-9d25-35160f7570fa	\N	\N	unknown
a137af48-144a-5ac0-979f-1ba617f6e8a4	ed618766-3d38-54ab-9d25-35160f7570fa	\N	\N	unknown
0e1feb29-291c-58d1-9097-a9cd42009240	ed618766-3d38-54ab-9d25-35160f7570fa	\N	\N	unknown
81e5837a-dadc-54d5-94af-35e229bfae15	ed618766-3d38-54ab-9d25-35160f7570fa	\N	\N	unknown
bdb33ea7-8bd9-5d07-915b-3bd095c5f5df	ed618766-3d38-54ab-9d25-35160f7570fa	\N	\N	unknown
0f81cbff-8007-5514-9a58-1b64fa6c653f	ed618766-3d38-54ab-9d25-35160f7570fa	\N	\N	unknown
f8cf2138-8bcf-5ab3-9051-a2b576acce39	d9469ce0-6257-51ca-8c10-c2be3591e2ed	3500.00	USD	monthly
48fa6cdd-83b8-5781-b15a-eb773b73777a	d9469ce0-6257-51ca-8c10-c2be3591e2ed	1800.00	USD	monthly
825ce8de-402e-5e1e-8d38-1d317d881c46	d9469ce0-6257-51ca-8c10-c2be3591e2ed	1800.00	USD	monthly
1c2b6e7f-4187-51c6-abfc-78f871fc1195	d9469ce0-6257-51ca-8c10-c2be3591e2ed	2400.00	USD	monthly
6217b03f-3039-5fbd-a9fd-bddf65d3603f	d9469ce0-6257-51ca-8c10-c2be3591e2ed	3100.00	USD	monthly
be71645f-ea6e-5d9d-8e81-3e0eb113b16c	d9469ce0-6257-51ca-8c10-c2be3591e2ed	4300.00	USD	monthly
49515117-91b4-5960-b37a-39b036de42f3	d9469ce0-6257-51ca-8c10-c2be3591e2ed	2600.00	USD	monthly
720982c3-0e52-5b14-bee3-7d821da0fc86	d9469ce0-6257-51ca-8c10-c2be3591e2ed	1450.00	USD	monthly
ce90a033-54ea-53ca-ab06-e74d296f77a4	d9469ce0-6257-51ca-8c10-c2be3591e2ed	4300.00	USD	monthly
f773c52a-68d5-59d4-a75a-ffa62d6deb4f	d9469ce0-6257-51ca-8c10-c2be3591e2ed	3600.00	USD	monthly
9ee3907c-7294-5fc7-bfdc-2d1a75b0b0ea	d9469ce0-6257-51ca-8c10-c2be3591e2ed	1810.00	USD	monthly
00b25b47-9db8-57a2-89f0-5ad89dd6b27a	d9469ce0-6257-51ca-8c10-c2be3591e2ed	2800.00	USD	monthly
5441471e-f1f4-5319-b791-574ea946d9a0	d9469ce0-6257-51ca-8c10-c2be3591e2ed	5100.00	USD	monthly
298a6fa2-a1d9-509e-81ea-46fa3ab6bbbe	d9469ce0-6257-51ca-8c10-c2be3591e2ed	2300.00	USD	monthly
fac42f09-9031-50d9-b67f-58a2462c50c5	d9469ce0-6257-51ca-8c10-c2be3591e2ed	4650.00	USD	monthly
ba5643ed-ee57-5f60-8cdf-265541078f75	d9469ce0-6257-51ca-8c10-c2be3591e2ed	3800.00	USD	monthly
f8315ba4-68a0-560c-b017-888298fbe188	d9469ce0-6257-51ca-8c10-c2be3591e2ed	4700.00	USD	monthly
4beeafb8-edfb-57cd-a96e-9640a7becc76	d9469ce0-6257-51ca-8c10-c2be3591e2ed	7500.00	USD	monthly
0037406b-1834-53a7-8146-2f70278cc747	d9469ce0-6257-51ca-8c10-c2be3591e2ed	2500.00	USD	monthly
22743e25-2a40-5ce8-bae1-1338c73d6714	335e820c-99ee-56a4-be6d-632aef774fec	7800.00	USD	monthly
1f627989-17c6-5c0d-924d-dc79726a9afe	335e820c-99ee-56a4-be6d-632aef774fec	4500.00	USD	monthly
5c75f6ee-5f74-54e2-ba9f-37e3a3c561c0	335e820c-99ee-56a4-be6d-632aef774fec	3500.00	USD	monthly
4e3fa6e4-2676-500a-932a-a9b20d783096	335e820c-99ee-56a4-be6d-632aef774fec	3200.00	USD	monthly
0f2c7ba7-f666-5e4b-8e2f-b8865b6c01bb	335e820c-99ee-56a4-be6d-632aef774fec	3200.00	USD	monthly
cd858c6e-761d-5cb4-94e2-994a6567bdd8	335e820c-99ee-56a4-be6d-632aef774fec	3300.00	USD	monthly
a89f7b89-6b95-5298-bde8-c7abd04cfcb1	335e820c-99ee-56a4-be6d-632aef774fec	3200.00	USD	monthly
13e82e9a-f207-57e4-a815-38d40e52f49b	335e820c-99ee-56a4-be6d-632aef774fec	8000.00	USD	monthly
6957098a-7cf3-5835-ba46-bd46df4a13e6	335e820c-99ee-56a4-be6d-632aef774fec	15500.00	USD	monthly
4a1a3788-b7d9-5c01-813d-8229abb1de7c	335e820c-99ee-56a4-be6d-632aef774fec	2900.00	USD	monthly
61fe0536-03e7-571b-acb4-fec85d756575	335e820c-99ee-56a4-be6d-632aef774fec	2900.00	USD	monthly
ad638068-f9fb-5237-882d-b7bf21b34aab	335e820c-99ee-56a4-be6d-632aef774fec	1900.00	USD	monthly
48eb7120-1556-5875-a473-ebbb634358c9	335e820c-99ee-56a4-be6d-632aef774fec	3700.00	USD	monthly
c011807a-c035-554b-9f32-64c718186cff	335e820c-99ee-56a4-be6d-632aef774fec	3300.00	USD	monthly
aa0de8aa-6433-5ea6-a5a3-20d4ea298058	335e820c-99ee-56a4-be6d-632aef774fec	1150.00	USD	monthly
5e3095a3-3e23-5ee9-8ddc-770963f8f5d0	335e820c-99ee-56a4-be6d-632aef774fec	13300.00	USD	monthly
935b05e2-e4b4-5997-85be-08e8922368c5	335e820c-99ee-56a4-be6d-632aef774fec	2350.00	USD	monthly
e48882eb-2665-5978-addf-3b7ed3059434	335e820c-99ee-56a4-be6d-632aef774fec	2650.00	USD	monthly
d0f30099-fd16-562e-bdef-328906281061	335e820c-99ee-56a4-be6d-632aef774fec	3500.00	USD	monthly
c20e9d87-8440-57f8-97be-fcb4c8f7e637	335e820c-99ee-56a4-be6d-632aef774fec	2450.00	USD	monthly
c817f1ff-7fc8-5812-a719-2c903e4fe29f	8a4abbcb-2f4e-57a9-8751-b85780b629bd	7500.00	USD	monthly
de775dc1-8385-5089-99e1-74a4ae63e2bb	8a4abbcb-2f4e-57a9-8751-b85780b629bd	3000.00	USD	monthly
748996bb-7072-513c-b00b-cdb94b41e5ef	8a4abbcb-2f4e-57a9-8751-b85780b629bd	1800.00	USD	monthly
d217fd24-605f-5435-b30f-96ea6453da9f	8a4abbcb-2f4e-57a9-8751-b85780b629bd	5000.00	USD	monthly
13baabc5-5502-5cb2-abb3-10067260d75a	8a4abbcb-2f4e-57a9-8751-b85780b629bd	4750.00	USD	monthly
2e7b6b37-8a8a-5c80-a8e3-477fa930004d	8a4abbcb-2f4e-57a9-8751-b85780b629bd	2800.00	USD	monthly
9b80431a-184d-5685-b7cc-a7c27d20b3b9	8a4abbcb-2f4e-57a9-8751-b85780b629bd	1850.00	USD	monthly
8dbd30f3-e5d3-54fd-be58-de65482fc259	8a4abbcb-2f4e-57a9-8751-b85780b629bd	1500.00	USD	monthly
9b8218a3-4cc0-5ae0-a6f0-b02c53e87a8c	8a4abbcb-2f4e-57a9-8751-b85780b629bd	3600.00	USD	monthly
78f8cb77-e4b8-537a-9e8e-b919ce79eab3	8a4abbcb-2f4e-57a9-8751-b85780b629bd	3600.00	USD	monthly
b0aebf89-d612-5f6c-a331-52af0e4124d5	8a4abbcb-2f4e-57a9-8751-b85780b629bd	4500.00	USD	monthly
8839bbb6-4d00-5d02-a6ed-1523e50a16cb	8a4abbcb-2f4e-57a9-8751-b85780b629bd	3500.00	USD	monthly
6701a371-3263-5ad9-8526-6805b6756d35	8a4abbcb-2f4e-57a9-8751-b85780b629bd	1800.00	USD	monthly
9646407e-0b97-556f-bee5-d0f70b44fdc5	8a4abbcb-2f4e-57a9-8751-b85780b629bd	8000.00	USD	monthly
c269a023-da53-5451-a565-9bcec5b5fbe9	8a4abbcb-2f4e-57a9-8751-b85780b629bd	4200.00	USD	monthly
4615600e-36e5-597c-a1c5-683e21ea3593	8a4abbcb-2f4e-57a9-8751-b85780b629bd	2200.00	USD	monthly
6873442e-8f6c-5ea4-a0ba-d20976a9fd2a	8a4abbcb-2f4e-57a9-8751-b85780b629bd	4300.00	USD	monthly
ba2dd60c-f5c7-5c44-95f2-a97fd6b73fab	8a4abbcb-2f4e-57a9-8751-b85780b629bd	4200.00	USD	monthly
8a728546-d2e8-5145-a9ed-fa1887c7aa5f	8a4abbcb-2f4e-57a9-8751-b85780b629bd	3100.00	USD	monthly
82e35a95-33b5-5267-bc6b-487c42c43bfe	8a4abbcb-2f4e-57a9-8751-b85780b629bd	3600.00	USD	monthly
9398023d-76b6-53a2-b91c-b6c3754d968c	ea4824ec-5e80-504a-8943-ae8da87d53a7	1500.00	USD	monthly
d86cfdd2-e496-57a7-9aed-8f18a6911fb2	ea4824ec-5e80-504a-8943-ae8da87d53a7	2200.00	USD	monthly
7e803275-5549-5064-a48b-b955888e0768	ea4824ec-5e80-504a-8943-ae8da87d53a7	2400.00	USD	monthly
a2ee8a65-6f9d-5010-a823-0b58863e7020	ea4824ec-5e80-504a-8943-ae8da87d53a7	6500.00	USD	monthly
0fb6889d-d850-59f6-b996-c16623864689	ea4824ec-5e80-504a-8943-ae8da87d53a7	2000.00	USD	monthly
2069a478-de68-5ac2-b318-f02840c2059c	ea4824ec-5e80-504a-8943-ae8da87d53a7	1850.00	USD	monthly
68629f54-3520-5394-b1b3-d4107e8d68c1	ea4824ec-5e80-504a-8943-ae8da87d53a7	2250.00	USD	monthly
c1eb174d-256d-598a-94c2-e81bef5f1fac	ea4824ec-5e80-504a-8943-ae8da87d53a7	2300.00	USD	monthly
d18fe643-48ed-5ece-9c04-d62026d27968	ea4824ec-5e80-504a-8943-ae8da87d53a7	3300.00	USD	monthly
d1e63e5f-2a65-592a-8987-d35c53f755bb	ea4824ec-5e80-504a-8943-ae8da87d53a7	2750.00	USD	monthly
2de66de0-ab82-55c5-8e70-5ea05737c9bc	ea4824ec-5e80-504a-8943-ae8da87d53a7	3300.00	USD	monthly
ec4cd578-abd7-5005-a514-db9e70183cbb	ea4824ec-5e80-504a-8943-ae8da87d53a7	3300.00	USD	monthly
edab3169-f9d9-5362-babb-236ccd029de4	ea4824ec-5e80-504a-8943-ae8da87d53a7	3250.00	USD	monthly
3b6ea292-1c72-58d2-ad73-368e252f8b3b	ea4824ec-5e80-504a-8943-ae8da87d53a7	3000.00	USD	monthly
25993cac-70f7-5cc0-aa8b-c5374807f465	ea4824ec-5e80-504a-8943-ae8da87d53a7	3700.00	USD	monthly
b6baac86-fbc4-5e51-a1a5-d666be8fb5e9	ea4824ec-5e80-504a-8943-ae8da87d53a7	14000.00	USD	monthly
46b0d946-4616-5427-8437-9f8e0619c35c	ea4824ec-5e80-504a-8943-ae8da87d53a7	4600.00	USD	monthly
6df5fd89-6685-57a4-960d-50d10c9481ce	ea4824ec-5e80-504a-8943-ae8da87d53a7	3000.00	USD	monthly
fac21a57-8550-50d7-8362-873d65e642fc	ea4824ec-5e80-504a-8943-ae8da87d53a7	7200.00	USD	monthly
1f731b4c-1f5d-55b5-bdf9-c8fd1dd522de	ea4824ec-5e80-504a-8943-ae8da87d53a7	33000.00	USD	monthly
c944fb6a-0432-5124-9155-9dbc0137983b	8fd5a7ae-4fd2-5895-8cdc-a2f471f1ace8	4300.00	USD	monthly
e8a5ebde-4fba-5cd3-a9e0-d1642925dbd0	8fd5a7ae-4fd2-5895-8cdc-a2f471f1ace8	4750.00	USD	monthly
a45176e5-fdf5-5f46-b2f4-ad6ae8c46698	8fd5a7ae-4fd2-5895-8cdc-a2f471f1ace8	3300.00	USD	monthly
5740459a-a5d8-52ae-b4dc-2d8ef9e9eb64	8fd5a7ae-4fd2-5895-8cdc-a2f471f1ace8	2100.00	USD	monthly
5ac67ef2-75c4-5ff2-85e3-ce6241714164	8fd5a7ae-4fd2-5895-8cdc-a2f471f1ace8	4500.00	USD	monthly
b879bf7b-38ef-5376-97a7-1d04cc645ef6	8fd5a7ae-4fd2-5895-8cdc-a2f471f1ace8	4300.00	USD	monthly
5a84d8fd-2bf1-5d05-a35a-4ec4e4320d65	8fd5a7ae-4fd2-5895-8cdc-a2f471f1ace8	4150.00	USD	monthly
8b08c512-5d44-5f50-8e7f-45ef9f656f3e	8fd5a7ae-4fd2-5895-8cdc-a2f471f1ace8	2650.00	USD	monthly
25f5dc98-0c8d-5e5d-9967-bcf52ab1b43b	8fd5a7ae-4fd2-5895-8cdc-a2f471f1ace8	2450.00	USD	monthly
f06648f7-68d9-52aa-899f-20e619a9fc61	8fd5a7ae-4fd2-5895-8cdc-a2f471f1ace8	3200.00	USD	monthly
08bbacdb-ccd0-5d31-b400-72f981ae575a	8fd5a7ae-4fd2-5895-8cdc-a2f471f1ace8	2000.00	USD	monthly
3f251f67-251a-550e-9dc1-974d3bd8b675	8fd5a7ae-4fd2-5895-8cdc-a2f471f1ace8	3200.00	USD	monthly
658b7304-fb6b-5ffb-9fb0-59b0d8b6daf1	8fd5a7ae-4fd2-5895-8cdc-a2f471f1ace8	4100.00	USD	monthly
5b2b3b01-395b-581d-8af5-37bf0a6c87fc	6b9eabec-bb2f-5dbf-8410-17ef90258b2c	65000.00	ETB	monthly
352f536d-c554-51d2-bec8-6435567fb7d3	6b9eabec-bb2f-5dbf-8410-17ef90258b2c	40000.00	ETB	monthly
f0602ba4-3a00-5e83-b4a7-38a243dc77c4	6b9eabec-bb2f-5dbf-8410-17ef90258b2c	45000.00	ETB	monthly
34ba30fe-8985-5b75-bc54-4b46032a0bdb	6b9eabec-bb2f-5dbf-8410-17ef90258b2c	200000.00	ETB	monthly
6a62cc08-da11-5452-9bb3-ecfb9cb1f25f	6b9eabec-bb2f-5dbf-8410-17ef90258b2c	35000.00	ETB	monthly
0c9b42c2-d6f0-5550-af76-7dbe370c4984	6b9eabec-bb2f-5dbf-8410-17ef90258b2c	35000.00	ETB	monthly
10bfb3bc-086e-549b-83d2-7a98af8ba2e4	6b9eabec-bb2f-5dbf-8410-17ef90258b2c	65000.00	ETB	monthly
4f2a3e38-46d2-5b1c-8199-8bffa0e887b6	6b9eabec-bb2f-5dbf-8410-17ef90258b2c	120000.00	ETB	monthly
31f87a95-e723-5290-97d3-25d683f490d7	6b9eabec-bb2f-5dbf-8410-17ef90258b2c	45000.00	ETB	monthly
4b343376-b529-5a02-af25-d95cad57d3df	6b9eabec-bb2f-5dbf-8410-17ef90258b2c	90000.00	ETB	monthly
2e6a966a-282f-5277-ad91-f3f16afe0ac7	6b9eabec-bb2f-5dbf-8410-17ef90258b2c	60000.00	ETB	monthly
f948a035-9dc4-5a57-8373-bc395b669b73	6b9eabec-bb2f-5dbf-8410-17ef90258b2c	60000.00	ETB	monthly
ad888c2c-6405-51aa-9852-c2d16a29d9fb	6b9eabec-bb2f-5dbf-8410-17ef90258b2c	80000.00	ETB	monthly
741951cb-a8d5-5a49-9576-ecb22ac52bb3	6b9eabec-bb2f-5dbf-8410-17ef90258b2c	40000.00	ETB	monthly
5ab3ff31-0212-5955-8cfb-b74553fac696	6b9eabec-bb2f-5dbf-8410-17ef90258b2c	45000.00	ETB	monthly
256b41f5-20f7-5ad0-90c8-7b27de06d57b	6b9eabec-bb2f-5dbf-8410-17ef90258b2c	80000.00	ETB	monthly
d0033771-3ac7-5a80-bfb2-bf9b7e75cc94	6b9eabec-bb2f-5dbf-8410-17ef90258b2c	95000.00	ETB	monthly
3f8d945b-e810-5cc4-a13f-758b92835302	6b9eabec-bb2f-5dbf-8410-17ef90258b2c	130000.00	ETB	monthly
4f8391b2-4387-56ce-9bbb-98dd0be73416	6b9eabec-bb2f-5dbf-8410-17ef90258b2c	200000.00	ETB	monthly
4bc61667-e4e1-54f9-9b07-8891f0cd002d	6b9eabec-bb2f-5dbf-8410-17ef90258b2c	90000.00	ETB	monthly
45898c84-3d1b-5868-8ad0-a2cf9a81e24f	78b0d429-4a0b-559c-9932-132c5b96465a	40000.00	ETB	monthly
878c3b39-97f6-5392-bb6f-6c59936d8cb2	78b0d429-4a0b-559c-9932-132c5b96465a	35000.00	ETB	monthly
0289875e-6d50-5ddd-96a3-25761cfa794f	78b0d429-4a0b-559c-9932-132c5b96465a	20000.00	ETB	monthly
ba1990ba-9cff-5f85-8eae-3e563ae0a700	78b0d429-4a0b-559c-9932-132c5b96465a	120000.00	ETB	monthly
2ba01272-46dd-597c-89a0-8fb526b00f8a	78b0d429-4a0b-559c-9932-132c5b96465a	30000.00	ETB	monthly
95b1b6ce-fb06-571b-94de-4c9108ecd8a7	78b0d429-4a0b-559c-9932-132c5b96465a	15000.00	ETB	monthly
29bda81e-e605-5575-aff8-96c6cf293629	78b0d429-4a0b-559c-9932-132c5b96465a	18000.00	ETB	monthly
b1e15dde-7e43-53aa-8674-41c44dd7def4	78b0d429-4a0b-559c-9932-132c5b96465a	25000.00	ETB	monthly
e3c92a45-4354-5a63-877f-ab734db50fa4	78b0d429-4a0b-559c-9932-132c5b96465a	14000.00	ETB	monthly
9a94e936-fbf0-5011-a464-19e190593af4	78b0d429-4a0b-559c-9932-132c5b96465a	25000.00	ETB	monthly
ebf060a8-7d55-5052-8521-c1450fb1e210	8a57d6f2-b28d-59a0-82e3-1a81f1fca059	37500.00	ETB	monthly
fbce9869-d8c8-52d5-b0f9-43da6d16f6e1	8a57d6f2-b28d-59a0-82e3-1a81f1fca059	40000.00	ETB	monthly
85f3121a-69d8-5b7b-b0cf-480460365815	8a57d6f2-b28d-59a0-82e3-1a81f1fca059	35000.00	ETB	monthly
56726df5-1a1f-5f61-833e-31c77d52f593	8a57d6f2-b28d-59a0-82e3-1a81f1fca059	55000.00	ETB	monthly
95b3237e-20b0-54a2-a3cc-e92eb3fed860	8a57d6f2-b28d-59a0-82e3-1a81f1fca059	45000.00	ETB	monthly
8b948fa3-6a08-5486-844c-c63959e9a78f	8a57d6f2-b28d-59a0-82e3-1a81f1fca059	120000.00	ETB	monthly
3e9afb16-0edb-5a0a-a65b-6da655af4970	8a57d6f2-b28d-59a0-82e3-1a81f1fca059	33000.00	ETB	monthly
4fd45c85-9045-56e0-882d-f0a2eb5096f9	8a57d6f2-b28d-59a0-82e3-1a81f1fca059	80000.00	ETB	monthly
b3397462-5d82-503a-9677-719132ce94e3	8a57d6f2-b28d-59a0-82e3-1a81f1fca059	35000.00	ETB	monthly
c3801ca2-6812-519e-a16e-d62c3c84fac8	8a57d6f2-b28d-59a0-82e3-1a81f1fca059	150000.00	ETB	monthly
a4ced154-6a4f-5a88-9e9f-87545f186c3e	8a57d6f2-b28d-59a0-82e3-1a81f1fca059	80000.00	ETB	monthly
82e099eb-70e4-58d3-8d30-485b1d8beafc	8a57d6f2-b28d-59a0-82e3-1a81f1fca059	70000.00	ETB	monthly
04253a55-116b-51e0-be48-c261896096a6	8a57d6f2-b28d-59a0-82e3-1a81f1fca059	100000.00	ETB	monthly
5c2cf332-81d1-5535-bbb2-fb1948857996	8a57d6f2-b28d-59a0-82e3-1a81f1fca059	65000.00	ETB	monthly
79acd9e8-a630-5747-9b2a-fdd7cddd008a	8a57d6f2-b28d-59a0-82e3-1a81f1fca059	55000.00	ETB	monthly
f9c5a440-705c-5da6-a051-e476a98314e0	8a57d6f2-b28d-59a0-82e3-1a81f1fca059	75000.00	ETB	monthly
f75f6ef9-a19c-5895-9830-3e4ab5128065	8a57d6f2-b28d-59a0-82e3-1a81f1fca059	70000.00	ETB	monthly
bd6bc6c4-1fae-5988-8b4e-5dc143eafe87	8a57d6f2-b28d-59a0-82e3-1a81f1fca059	100000.00	ETB	monthly
044e451d-57f0-502f-a225-6366409bc5ff	8a57d6f2-b28d-59a0-82e3-1a81f1fca059	24000.00	ETB	monthly
7aaea3ea-617d-52a4-9460-012c2e233334	8a57d6f2-b28d-59a0-82e3-1a81f1fca059	32000.00	ETB	monthly
44a2c6a9-74c2-518f-9fca-1f29ce8c4f4a	8a57d6f2-b28d-59a0-82e3-1a81f1fca059	50000.00	ETB	monthly
a7509184-e6d1-5f66-ade7-45327a619524	8a57d6f2-b28d-59a0-82e3-1a81f1fca059	150000.00	ETB	monthly
a2072e6d-2f37-5a46-9d56-b47605efccd9	8a57d6f2-b28d-59a0-82e3-1a81f1fca059	70000.00	ETB	monthly
78b3351b-fd16-5db8-96b4-1e45117d30f3	8a57d6f2-b28d-59a0-82e3-1a81f1fca059	100000.00	ETB	monthly
951b444e-aced-507f-af95-989915563c0a	8a57d6f2-b28d-59a0-82e3-1a81f1fca059	170000.00	ETB	monthly
c3e291f8-a21d-5f94-a481-d720920b6741	8a57d6f2-b28d-59a0-82e3-1a81f1fca059	36000.00	ETB	monthly
8e947d6f-40b6-5f1c-bb76-67c0c654f93e	8a57d6f2-b28d-59a0-82e3-1a81f1fca059	45000.00	ETB	monthly
14308b41-1fbb-5dbb-84bc-70940fb2a46e	8a57d6f2-b28d-59a0-82e3-1a81f1fca059	120000.00	ETB	monthly
bc4437da-9d96-56c3-aee7-66bcd2333779	8a57d6f2-b28d-59a0-82e3-1a81f1fca059	60000.00	ETB	monthly
78a9052e-ef0e-5a01-90fc-dcb2af317fc7	8a57d6f2-b28d-59a0-82e3-1a81f1fca059	65000.00	ETB	monthly
06349807-eb88-5698-bddf-a9fec8b6dd41	8a57d6f2-b28d-59a0-82e3-1a81f1fca059	45000.00	ETB	monthly
74ac17b1-2d1e-5198-8975-7da2b19b2cf7	8a57d6f2-b28d-59a0-82e3-1a81f1fca059	70000.00	ETB	monthly
6ca81fa7-f5b9-59bb-90fd-28bd5992a01b	8a57d6f2-b28d-59a0-82e3-1a81f1fca059	145000.00	ETB	monthly
7caa0b75-9a38-5260-9df0-3827da69d0c8	8a57d6f2-b28d-59a0-82e3-1a81f1fca059	70000.00	ETB	monthly
163b14f1-10b2-5fb3-8982-864d3c54b96a	8a57d6f2-b28d-59a0-82e3-1a81f1fca059	65000.00	ETB	monthly
9b9cd35b-de91-5021-806f-52201a59ef4b	8a57d6f2-b28d-59a0-82e3-1a81f1fca059	700000.00	ETB	monthly
b2bd3b58-3051-53ba-a25b-d7c01d293c2d	8a57d6f2-b28d-59a0-82e3-1a81f1fca059	35000.00	ETB	monthly
6375f9c1-d32a-54bb-8200-4f33b4d1c6f5	8a57d6f2-b28d-59a0-82e3-1a81f1fca059	75000.00	ETB	monthly
624a2620-cfcd-5f4c-bdf8-078672e3e979	8a57d6f2-b28d-59a0-82e3-1a81f1fca059	55000.00	ETB	monthly
268a271c-5668-5d9e-b340-8c9c29b86b42	8a57d6f2-b28d-59a0-82e3-1a81f1fca059	60000.00	ETB	monthly
3b758e7d-2bec-5bae-9b52-985b7c299c88	8a57d6f2-b28d-59a0-82e3-1a81f1fca059	45000.00	ETB	monthly
ae1e6532-bf55-5ce0-918a-a022215773ca	8a57d6f2-b28d-59a0-82e3-1a81f1fca059	35000.00	ETB	monthly
6ad6d33c-288b-58aa-8708-4e878cdf1408	8a57d6f2-b28d-59a0-82e3-1a81f1fca059	45000.00	ETB	monthly
88db13d8-43af-56fa-aec0-23e500e1bee9	8a57d6f2-b28d-59a0-82e3-1a81f1fca059	35000.00	ETB	monthly
d1bd2198-1493-51c5-9c32-47e11ef29f26	8a57d6f2-b28d-59a0-82e3-1a81f1fca059	45000.00	ETB	monthly
1da5fd47-047b-5233-bd07-be7f48815ce2	8a57d6f2-b28d-59a0-82e3-1a81f1fca059	70000.00	ETB	monthly
c39f97de-defd-5667-99f8-9d9b41b0b25f	8a57d6f2-b28d-59a0-82e3-1a81f1fca059	180000.00	ETB	monthly
596c9bb1-72a8-5cb8-aab5-55243db027f2	8a57d6f2-b28d-59a0-82e3-1a81f1fca059	75000.00	ETB	monthly
02bf0f8e-cadf-5047-8b44-f0a1e12f1cb4	8a57d6f2-b28d-59a0-82e3-1a81f1fca059	18000.00	ETB	monthly
1184c2ce-861d-5d03-ab3c-756a2d88461a	8a57d6f2-b28d-59a0-82e3-1a81f1fca059	100000.00	ETB	monthly
67dac2f3-321d-5e4c-9411-7be240193437	8a57d6f2-b28d-59a0-82e3-1a81f1fca059	150000.00	ETB	monthly
5b5776a5-a2e5-5ab4-80d8-d137ae306df1	8a57d6f2-b28d-59a0-82e3-1a81f1fca059	80000.00	ETB	monthly
defc250c-fda4-5376-8c62-2c41fac2c26c	8a57d6f2-b28d-59a0-82e3-1a81f1fca059	75000.00	ETB	monthly
660b5b84-287e-5ceb-af0c-26aa19847f18	8a57d6f2-b28d-59a0-82e3-1a81f1fca059	30000.00	ETB	monthly
9f89a32b-3655-52c0-875f-ba927e0e657b	8a57d6f2-b28d-59a0-82e3-1a81f1fca059	120000.00	ETB	monthly
8e81be5a-7031-5856-bb62-31775889c762	8a57d6f2-b28d-59a0-82e3-1a81f1fca059	50000.00	ETB	monthly
5b937ad9-3f63-5913-a3d1-b7f8b9427484	8a57d6f2-b28d-59a0-82e3-1a81f1fca059	45000.00	ETB	monthly
d6902753-c51d-5abc-bffa-d77f4f86bb57	8a57d6f2-b28d-59a0-82e3-1a81f1fca059	40000.00	ETB	monthly
f8e77a50-68f1-51da-89a4-b8c17d5acb79	8a57d6f2-b28d-59a0-82e3-1a81f1fca059	65000.00	ETB	monthly
6cb14c48-4b78-5094-a057-5af4d84ed161	8a57d6f2-b28d-59a0-82e3-1a81f1fca059	60000.00	ETB	monthly
a2540264-4687-52a1-a396-55d03eb22cc7	14eb845f-1f6d-5688-ac44-98fa4512497a	2000.00	ETB	monthly
679eb807-5f9c-5221-a7d3-679c9bbcf491	14eb845f-1f6d-5688-ac44-98fa4512497a	37000.00	ETB	monthly
5e3b7946-f4aa-51dc-92ee-4a9301e6dbd3	14eb845f-1f6d-5688-ac44-98fa4512497a	55000.00	ETB	monthly
d3aa286f-3187-5514-97de-868e8d825c7d	14eb845f-1f6d-5688-ac44-98fa4512497a	85000.00	ETB	monthly
9fb423fd-010e-50fe-a8e2-fbfe7eb97ad5	14eb845f-1f6d-5688-ac44-98fa4512497a	35000.00	ETB	monthly
9ff7e61d-7889-5310-8f0c-06a4f71cf391	14eb845f-1f6d-5688-ac44-98fa4512497a	22000.00	ETB	monthly
77c16c87-3ebf-5061-bcd1-2306a55d85bf	14eb845f-1f6d-5688-ac44-98fa4512497a	20000.00	ETB	monthly
a1cd9543-35ee-5b34-939e-7eb74bff1261	14eb845f-1f6d-5688-ac44-98fa4512497a	55000.00	ETB	monthly
d4aaebd2-73a0-53e6-9b15-24a5af7ea087	14eb845f-1f6d-5688-ac44-98fa4512497a	380000.00	ETB	monthly
8960a16d-8a31-5c74-a6b3-cbc8944624d6	14eb845f-1f6d-5688-ac44-98fa4512497a	40000.00	ETB	monthly
\.


--
-- Data for Name: listings; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.listings (id, source_code, source_url, area, original_area, property_type, bedrooms, size_m2, posted_at, confidence, verification_method, review_status, bathrooms, description, photo_url) FROM stdin;
6881b186-7f7f-538e-9424-70b5a7d79bd8	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/bole/901-4-bedroom-house	Bole	Bole	house	4	\N	\N	0.850	public_html	eligible	\N	\N	\N
5431f01d-1689-5d96-98c3-b9cb1a991953	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/bole/900-3-bedroom-house	Bole	Bole	house	3	\N	\N	0.850	public_html	eligible	\N	\N	\N
2f92d184-2a1c-577d-8447-94335abde8db	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/bole/899-4-bedroom-house	\N	\N	house	4	\N	\N	0.850	public_html	review	\N	\N	\N
c5dc2855-9b78-53a7-9e1f-97a41dda35b9	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/kirkos/895-2-bedroom-house	Kirkos	Kirkos	house	2	\N	\N	0.850	public_html	eligible	\N	\N	\N
389b9c0c-663f-502b-aed3-927c61707bd0	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/bole/894-4-bed-house	Bole	Bole	house	4	\N	\N	0.850	public_html	eligible	\N	\N	\N
b34608a0-845d-5f12-85b8-a473ed85e677	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/yeka/893-3-bedroom-house	Kazanchis	Kazanchis	house	3	\N	\N	0.850	public_html	eligible	\N	\N	\N
adc58d6c-a2db-506f-af2e-d685d0e9b004	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/nifas-silk-lafto/892-3-bedroom-house	\N	\N	house	3	\N	\N	0.850	public_html	review	\N	\N	\N
e96951b6-a468-5a09-914f-70d7c03e93cc	epc	https://ethiopiapropertycentre.com/for-rent/houses/detached-duplexes/addis-ababa/nifas-silk-lafto/891-4-bed-house	\N	\N	\N	4	\N	\N	0.850	public_html	review	\N	\N	\N
e235cf96-2dc7-5398-9c63-001acfe2f098	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/bole/890-3-bedroom-house	Bole	Bole	house	3	\N	\N	0.850	public_html	eligible	\N	\N	\N
48b4b4c6-6190-5f27-bef0-1ae28c86ad7a	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/nifas-silk-lafto/889-3-bed-house	\N	\N	house	3	\N	\N	0.850	public_html	review	\N	\N	\N
11c043bd-2b12-5663-a773-01b4ca3d56b8	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/bole/887-4-bedroom-house	Bole	Bole	house	4	\N	\N	0.850	public_html	eligible	\N	\N	\N
5d768cef-5c5e-56c0-87e4-e359188dcee6	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/bole/886-3-bedroom-house	Bole	Bole	house	3	\N	\N	0.850	public_html	eligible	\N	\N	\N
ac9937f2-91cb-5c08-81b2-3b4327f29a2c	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/yeka/885-4-bed-house	\N	\N	house	4	\N	\N	0.850	public_html	review	\N	\N	\N
1d2da392-d85a-5ef9-99b2-8f5f74ec92ab	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/bole/884-3-bedroom-house	Bole	Bole	house	3	\N	\N	0.850	public_html	eligible	\N	\N	\N
df0a751e-82c6-5a06-89ed-410bd0721db9	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/yeka/883-3-bedroom-house	\N	\N	house	3	\N	\N	0.850	public_html	review	\N	\N	\N
3c4304f5-1f04-57a3-a9dd-1c010da7b26e	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/bole/773-6-bedroom-house	\N	\N	house	6	\N	\N	0.850	public_html	review	\N	\N	\N
32660eca-f6c7-5cf2-a613-e4694d4a0d52	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/arada/772-3-bedroom-house	\N	\N	house	3	\N	\N	0.850	public_html	review	\N	\N	\N
33180c36-be4d-5452-8376-edaf35a702dd	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/bole/771-4-bedroom-house	Bole	Bole	house	4	\N	\N	0.850	public_html	eligible	\N	\N	\N
c247d70a-d1be-5329-b331-18b6961da08b	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/bole/770-3-bedroom-house	Bole	Bole	house	3	\N	\N	0.850	public_html	eligible	\N	\N	\N
7aa8a778-11a4-502f-b4ce-a74753d71f68	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/bole/769-5-bedroom-house	Bole	Bole	house	5	\N	\N	0.850	public_html	eligible	\N	\N	\N
32293ace-d76a-5bd8-a92e-76b24396310e	kirayaddis	https://kirayaddis.com/property/79-modern-apartment	Jemo	\N	apartment	2	\N	\N	0.650	search_index	review	\N	\N	\N
a324ae82-9f4d-578c-88b3-edc26bd7ca9f	kirayaddis	https://kirayaddis.com/property/143-apartment	Meskelflower	\N	apartment	2	\N	\N	0.650	search_index	review	\N	\N	\N
89e1f722-3476-5ede-98e0-b8e54dc9089c	kirayaddis	https://kirayaddis.com/property/115-studio-house-in-lafto	Lafto	\N	house	1	\N	\N	0.650	search_index	review	\N	\N	\N
801ef6e1-3264-5f2d-b685-0e54650cb6ba	betdelala	https://betdelala.com/property/10000-1-bedroom-9-sqm-gerji-addis-ababa-ethiopia	Bole	\N	\N	1	\N	2026-12-24 18:31:14+00	0.850	public_html	review	\N	\N	\N
13efc984-b1e4-5757-ab55-6d131bae4e6a	betdelala	https://betdelala.com/property/4060-3-bedroom-105-sqm-49-addis-ababa-ethiopia	Bole	\N	apartment	3	\N	2026-12-24 14:30:18+00	0.850	public_html	eligible	\N	\N	\N
5e0961c2-181b-5709-95bc-a74c306d8cfa	betdelala	https://betdelala.com/property/4060-49-2-bedroom-72-sqm-ayat-49-addis-ababa-ethiopia	Ayat	\N	apartment	2	\N	2026-12-24 18:48:44+00	0.850	public_html	eligible	\N	\N	\N
5ac2c13d-a2ab-5a7a-8fc9-5cfd7efc8136	betdelala	https://betdelala.com/property/4060-3-bedroom-105-sqm-addis-ababa-ethiopia	Ayat	\N	apartment	3	\N	2026-12-24 18:51:53+00	0.850	public_html	eligible	\N	\N	\N
fe6ef415-8ac6-5481-a654-aa1445047425	betdelala	https://betdelala.com/property/fully-furnished-2-bed-room-apartment-at-megenagna-4060-2-bedroom-84-sqm-megenagna-addis-ababa-ethiopia	Bole	\N	apartment	2	\N	2026-12-24 14:30:27+00	0.850	public_html	eligible	\N	\N	\N
61f1bf8d-bf12-5802-9243-98fa71b49365	betdelala	https://betdelala.com/property/4060-49-1-bedroom-58-sqm-49-addis-ababa-ethiopia	Ayat	\N	\N	1	\N	2026-12-24 18:52:28+00	0.850	public_html	review	\N	\N	\N
76ddeab6-9091-5592-815d-9858c4fd9d9e	yourdelala	https://t.me/YourDelala_Property/822	\N	\N	\N	2	\N	2026-12-09 13:10:59+00	0.750	public_html	review	\N	\N	\N
74242d24-9ff6-5404-b834-fd26fe9f9a4a	yourdelala	https://t.me/YourDelala_Property/830	\N	\N	\N	\N	\N	2026-12-12 14:25:50+00	0.750	public_html	review	\N	\N	\N
566e5702-9d70-5ce6-a004-73f68aa2864c	yourdelala	https://t.me/YourDelala_Property/815	\N	\N	\N	1	\N	2026-12-08 21:05:13+00	0.750	public_html	review	\N	\N	\N
c358019d-60bc-5b18-80fc-b9f486f701dd	yourdelala	https://t.me/YourDelala_Property/801	Sarbet	\N	\N	\N	\N	2026-11-30 09:07:20+00	0.750	public_html	review	\N	\N	\N
9f15be30-a588-50d0-b658-402d40e64293	yourdelala	https://t.me/YourDelala_Property/766	\N	\N	\N	\N	\N	2026-11-05 16:17:44+00	0.750	public_html	review	\N	\N	\N
30e39652-9926-5816-912d-f13c12617d07	yourdelala	https://t.me/YourDelala_Property/767	Bole	\N	apartment	1	\N	2026-11-09 16:44:22+00	0.750	public_html	review	\N	\N	\N
b8b58167-9704-5ac9-9a13-06eb1fdc59a6	yourdelala	https://t.me/YourDelala_Property/777	\N	\N	\N	\N	\N	2026-11-18 11:43:33+00	0.750	public_html	review	\N	\N	\N
2fc2498c-71d8-5d1a-b91c-76fc6b61a813	yourdelala	https://t.me/YourDelala_Property/745	\N	\N	\N	\N	\N	2026-10-30 10:14:59+00	0.750	public_html	review	\N	\N	\N
6d9a0b2b-f20d-5c0d-abc5-2d7c19310aaa	yourdelala	https://t.me/YourDelala_Property/728	CMC	\N	apartment	3	\N	2026-10-21 06:26:45+00	0.750	public_html	review	\N	\N	\N
c8bbf3c3-d5b9-582f-b7e0-34931d59f805	yourdelala	https://t.me/YourDelala_Property/730	\N	\N	apartment	\N	\N	2026-10-22 15:33:13+00	0.750	public_html	review	\N	\N	\N
db950333-1420-5bb1-8589-c50ae6391541	yourdelala	https://t.me/YourDelala_Property/734	\N	\N	\N	\N	\N	2026-10-26 09:27:40+00	0.750	public_html	review	\N	\N	\N
564deae3-9490-5784-9fe9-dd03cdb54cd5	yourdelala	https://t.me/YourDelala_Property/702	\N	\N	\N	3	\N	2026-10-05 23:15:56+00	0.750	public_html	review	\N	\N	\N
cf77d6d7-7dce-5235-b8fb-1d69c9b25e80	yourdelala	https://t.me/YourDelala_Property/707	4 Kilo	\N	\N	\N	\N	2026-10-06 14:42:35+00	0.750	public_html	review	\N	\N	\N
4b24e5d0-2b5e-5854-8195-ec694f2d43ea	yourdelala	https://t.me/YourDelala_Property/710	\N	\N	apartment	2	\N	2026-10-08 05:51:41+00	0.750	public_html	review	\N	\N	\N
d3f2aee6-fbe2-51e8-abfc-048bee40f39a	yourdelala	https://t.me/YourDelala_Property/715	\N	\N	\N	2	\N	2026-10-15 06:26:38+00	0.750	public_html	review	\N	\N	\N
a10dee07-9538-5c33-83d8-f5be4212d30a	yourdelala	https://t.me/YourDelala_Property/657	\N	\N	\N	\N	\N	2026-09-02 16:55:26+00	0.750	public_html	review	\N	\N	\N
f53404d9-0614-533f-a499-5be6e3ad425c	yourdelala	https://t.me/YourDelala_Property/642	Gerji	\N	\N	\N	\N	2026-08-28 08:59:59+00	0.750	public_html	review	\N	\N	\N
a6950a2d-d441-5888-a48c-2a2d363e27f2	yourdelala	https://t.me/YourDelala_Property/629	\N	\N	house	1	\N	2026-08-25 19:49:01+00	0.750	public_html	review	\N	\N	\N
a82cc12e-0c8f-5820-921d-7761a220e0ad	yourdelala	https://t.me/YourDelala_Property/577	Ayat	\N	apartment	2	\N	2026-08-11 17:24:39+00	0.750	public_html	review	\N	\N	\N
50d1947d-7136-5dbd-bd1b-4403eed2c18c	yourdelala	https://t.me/YourDelala_Property/582	Ayat	\N	apartment	\N	\N	2026-08-13 19:08:42+00	0.750	public_html	review	\N	\N	\N
23e1ffc1-cff2-506e-9eb7-709bbec0da81	yourdelala	https://t.me/YourDelala_Property/586	\N	\N	apartment	1	\N	2026-08-15 07:38:13+00	0.750	public_html	review	\N	\N	\N
abffc318-9c5c-5604-9107-06bc00758b97	yourdelala	https://t.me/YourDelala_Property/564	Megenagna	\N	\N	\N	\N	2026-08-06 15:51:59+00	0.750	public_html	review	\N	\N	\N
00563cf3-c113-5ba0-899d-70bf4d6681c0	yourdelala	https://t.me/YourDelala_Property/529	\N	\N	\N	\N	\N	2026-07-24 09:07:58+00	0.750	public_html	review	\N	\N	\N
f08124f7-913c-5291-b651-6f2a91698550	yourdelala	https://t.me/YourDelala_Property/532	\N	\N	apartment	1	\N	2026-07-24 19:15:42+00	0.750	public_html	review	\N	\N	\N
3d12e8dd-eefc-598c-9251-d25700e63177	yourdelala	https://t.me/YourDelala_Property/533	Sarbet	\N	\N	\N	\N	2026-07-25 06:45:40+00	0.750	public_html	review	\N	\N	\N
7a8ae8aa-2dc1-528f-bdac-a9edb33daf1c	yourdelala	https://t.me/YourDelala_Property/505	\N	\N	\N	\N	\N	2026-07-19 09:14:26+00	0.750	public_html	review	\N	\N	\N
aa92981e-cf73-5fba-a9b9-4d65a00fb56c	yourdelala	https://t.me/YourDelala_Property/510	\N	\N	apartment	\N	\N	2026-07-21 04:00:26+00	0.750	public_html	review	\N	\N	\N
8371a6f9-77c5-5fee-864d-5d143158e5ee	yourdelala	https://t.me/YourDelala_Property/520	\N	\N	\N	\N	\N	2026-07-23 10:57:43+00	0.750	public_html	review	\N	\N	\N
106bd7bd-6898-590c-a3cd-b200d8f80880	yourdelala	https://t.me/YourDelala_Property/521	\N	\N	\N	\N	\N	2026-07-23 11:02:17+00	0.750	public_html	review	\N	\N	\N
b179ca6d-48f5-5b71-ac7d-bb3458073e81	yourdelala	https://t.me/YourDelala_Property/522	\N	\N	\N	\N	\N	2026-07-23 11:13:40+00	0.750	public_html	review	\N	\N	\N
ba287a86-4662-5611-8a19-412288f077cb	yourdelala	https://t.me/YourDelala_Property/489	\N	\N	apartment	\N	\N	2026-07-17 06:02:38+00	0.750	public_html	review	\N	\N	\N
b76beee2-7a33-5a0b-9aaa-85b1fbf00bef	yourdelala	https://t.me/YourDelala_Property/466	\N	\N	\N	2	\N	2026-07-13 13:17:53+00	0.750	public_html	review	\N	\N	\N
8891519c-9514-5357-924d-257143f948dc	yourdelala	https://t.me/YourDelala_Property/478	Bole	\N	apartment	\N	\N	2026-07-15 11:09:10+00	0.750	public_html	review	\N	\N	\N
602e0248-d694-5cab-8492-78c6b8581f9d	yourdelala	https://t.me/YourDelala_Property/445	Jemo	\N	\N	\N	\N	2026-07-11 09:24:50+00	0.750	public_html	review	\N	\N	\N
a137af48-144a-5ac0-979f-1ba617f6e8a4	yourdelala	https://t.me/YourDelala_Property/452	\N	\N	\N	\N	\N	2026-07-11 18:16:26+00	0.750	public_html	review	\N	\N	\N
0e1feb29-291c-58d1-9097-a9cd42009240	yourdelala	https://t.me/YourDelala_Property/417	Ayat	\N	\N	2	\N	2026-07-03 08:15:44+00	0.750	public_html	review	\N	\N	\N
81e5837a-dadc-54d5-94af-35e229bfae15	yourdelala	https://t.me/YourDelala_Property/429	Ayat	\N	apartment	\N	\N	2026-07-07 10:30:34+00	0.750	public_html	review	\N	\N	\N
bdb33ea7-8bd9-5d07-915b-3bd095c5f5df	yourdelala	https://t.me/YourDelala_Property/430	Ayat	\N	apartment	\N	\N	2026-07-07 16:40:13+00	0.750	public_html	review	\N	\N	\N
0f81cbff-8007-5514-9a58-1b64fa6c653f	yourdelala	https://t.me/YourDelala_Property/432	Ayat	\N	\N	\N	\N	2026-07-08 07:20:31+00	0.750	public_html	review	\N	\N	\N
f8cf2138-8bcf-5ab3-9051-a2b576acce39	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/bole/939-8-bedroom-house	Bole	Bole	house	8	\N	\N	0.850	public_html	eligible	\N	\N	\N
48fa6cdd-83b8-5781-b15a-eb773b73777a	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/bole/938-2-bedroom-house	Bole	Bole	house	2	\N	\N	0.850	public_html	eligible	\N	\N	\N
825ce8de-402e-5e1e-8d38-1d317d881c46	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/arada/935-3-bed-house	\N	\N	house	3	\N	\N	0.850	public_html	review	\N	\N	\N
1c2b6e7f-4187-51c6-abfc-78f871fc1195	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/bole/934-5-bedroom-house	Bole	Bole	house	5	\N	\N	0.850	public_html	eligible	\N	\N	\N
6217b03f-3039-5fbd-a9fd-bddf65d3603f	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/bole/933-3-bedroom-house	Bole	Bole	house	3	\N	\N	0.850	public_html	eligible	\N	\N	\N
be71645f-ea6e-5d9d-8e81-3e0eb113b16c	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/bole/932-4-bedroom-house	Bole	Bole	house	4	\N	\N	0.850	public_html	eligible	\N	\N	\N
49515117-91b4-5960-b37a-39b036de42f3	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/bole/931-3-bed-house	Bole	Bole	house	3	\N	\N	0.850	public_html	eligible	\N	\N	\N
720982c3-0e52-5b14-bee3-7d821da0fc86	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/bole/930-3-bedroom-house	\N	\N	house	3	\N	\N	0.850	public_html	review	\N	\N	\N
ce90a033-54ea-53ca-ab06-e74d296f77a4	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/bole/926-4-bedroom-house	Bole	Bole	house	4	\N	\N	0.850	public_html	eligible	\N	\N	\N
f773c52a-68d5-59d4-a75a-ffa62d6deb4f	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/bole/925-3-bedroom-house	Bole	Bole	house	\N	\N	\N	0.850	public_html	review	\N	\N	\N
9ee3907c-7294-5fc7-bfdc-2d1a75b0b0ea	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/bole/923-4-bed-house	\N	\N	house	4	\N	\N	0.850	public_html	review	\N	\N	\N
00b25b47-9db8-57a2-89f0-5ad89dd6b27a	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/bole/922-3-bedroom-house	Bole	Bole	house	3	\N	\N	0.850	public_html	eligible	\N	\N	\N
5441471e-f1f4-5319-b791-574ea946d9a0	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/nifas-silk-lafto/921-5-bedroom-house	\N	\N	house	5	\N	\N	0.850	public_html	review	\N	\N	\N
298a6fa2-a1d9-509e-81ea-46fa3ab6bbbe	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/kirkos/919-3-bedroom-house	\N	\N	house	3	\N	\N	0.850	public_html	review	\N	\N	\N
fac42f09-9031-50d9-b67f-58a2462c50c5	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/bole/916-4-bedroom-house	Bole	Bole	house	4	\N	\N	0.850	public_html	eligible	\N	\N	\N
ba5643ed-ee57-5f60-8cdf-265541078f75	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/jackros/913-4-bedroom-house	\N	\N	house	4	\N	\N	0.850	public_html	review	\N	\N	\N
f8315ba4-68a0-560c-b017-888298fbe188	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/bole/912-6-bedroom-house	Bole	Bole	house	6	\N	\N	0.850	public_html	eligible	\N	\N	\N
4beeafb8-edfb-57cd-a96e-9640a7becc76	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/bole/905-apartment-building	Bole	Bole	house	10	\N	\N	0.850	public_html	eligible	\N	\N	\N
0037406b-1834-53a7-8146-2f70278cc747	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/yeka/902-4-bedroom-house	\N	\N	house	4	\N	\N	0.850	public_html	review	\N	\N	\N
22743e25-2a40-5ce8-bae1-1338c73d6714	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/bole/1025-5-bedroom-house	\N	\N	house	5	\N	\N	0.850	public_html	review	\N	\N	\N
1f627989-17c6-5c0d-924d-dc79726a9afe	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/bole/1000-3-bedroom-house	Bole	Bole	house	3	\N	\N	0.850	public_html	eligible	\N	\N	\N
5c75f6ee-5f74-54e2-ba9f-37e3a3c561c0	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/bole/999-3-bedroom-house	Bole	Bole	house	3	\N	\N	0.850	public_html	eligible	\N	\N	\N
4e3fa6e4-2676-500a-932a-a9b20d783096	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/nifas-silk-lafto/998-4-bedroom-house	\N	\N	house	4	\N	\N	0.850	public_html	review	\N	\N	\N
0f2c7ba7-f666-5e4b-8e2f-b8865b6c01bb	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/bole/996-3-bedroom-house	Bole	Bole	house	3	\N	\N	0.850	public_html	eligible	\N	\N	\N
cd858c6e-761d-5cb4-94e2-994a6567bdd8	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/nifas-silk-lafto/995-4-bedroom-house	\N	\N	house	4	\N	\N	0.850	public_html	review	\N	\N	\N
a89f7b89-6b95-5298-bde8-c7abd04cfcb1	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/bole/988-3-bedroom-house	Bole	Bole	house	3	\N	\N	0.850	public_html	eligible	\N	\N	\N
13e82e9a-f207-57e4-a815-38d40e52f49b	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/kirkos/973-4-bedroom-house	\N	\N	house	4	\N	\N	0.850	public_html	review	\N	\N	\N
6957098a-7cf3-5835-ba46-bd46df4a13e6	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/kirkos/971-6-bedroom-house	\N	\N	house	6	\N	\N	0.850	public_html	review	\N	\N	\N
4a1a3788-b7d9-5c01-813d-8229abb1de7c	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/jackros/964-3-bedroom-house	\N	\N	house	3	\N	\N	0.850	public_html	review	\N	\N	\N
61fe0536-03e7-571b-acb4-fec85d756575	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/bole/954-4-bedroom-house	\N	\N	house	4	\N	\N	0.850	public_html	review	\N	\N	\N
ad638068-f9fb-5237-882d-b7bf21b34aab	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/bole/953-3-bedroom-house	\N	\N	house	3	\N	\N	0.850	public_html	review	\N	\N	\N
48eb7120-1556-5875-a473-ebbb634358c9	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/bole/952-6-bedroom-house	Bole	Bole	house	6	\N	\N	0.850	public_html	eligible	\N	\N	\N
c011807a-c035-554b-9f32-64c718186cff	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/bole/951-4-bedroom-house	Bole	Bole	house	4	\N	\N	0.850	public_html	eligible	\N	\N	\N
aa0de8aa-6433-5ea6-a5a3-20d4ea298058	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/nifas-silk-lafto/950-3-bedroom-house	\N	\N	house	3	\N	\N	0.850	public_html	review	\N	\N	\N
5e3095a3-3e23-5ee9-8ddc-770963f8f5d0	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/nifas-silk-lafto/948-5-bedroom-house	\N	\N	house	5	\N	\N	0.850	public_html	review	\N	\N	\N
935b05e2-e4b4-5997-85be-08e8922368c5	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/bole/947-4-bedroom-house	Bole	Bole	house	4	\N	\N	0.850	public_html	eligible	\N	\N	\N
e48882eb-2665-5978-addf-3b7ed3059434	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/bole/946-3-bedroom-house	Bole	Bole	house	3	\N	\N	0.850	public_html	eligible	\N	\N	\N
d0f30099-fd16-562e-bdef-328906281061	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/bole/944-5-bedroom-house	Bole	Bole	house	5	\N	\N	0.850	public_html	eligible	\N	\N	\N
c20e9d87-8440-57f8-97be-fcb4c8f7e637	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/bole/940-3-bedroom-house	Bole	Bole	house	3	\N	\N	0.850	public_html	eligible	\N	\N	\N
c817f1ff-7fc8-5812-a719-2c903e4fe29f	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/arada/1113-7-bedroom-house	\N	\N	house	7	\N	\N	0.850	public_html	review	\N	\N	\N
de775dc1-8385-5089-99e1-74a4ae63e2bb	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/bole/1111-5-bedroom-house	\N	\N	house	5	\N	\N	0.850	public_html	review	\N	\N	\N
748996bb-7072-513c-b00b-cdb94b41e5ef	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/arada/1110-3-bedroom-house	\N	\N	house	3	\N	\N	0.850	public_html	review	\N	\N	\N
d217fd24-605f-5435-b30f-96ea6453da9f	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/bole/1109-5-bedroom-house	Bole	Bole	house	5	\N	\N	0.850	public_html	eligible	\N	\N	\N
13baabc5-5502-5cb2-abb3-10067260d75a	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/bole/1107-5-bed-house	Bole	Bole	house	5	\N	\N	0.850	public_html	eligible	\N	\N	\N
2e7b6b37-8a8a-5c80-a8e3-477fa930004d	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/bole/1106-3-bed-house	Bole	Bole	house	3	\N	\N	0.850	public_html	eligible	\N	\N	\N
9b80431a-184d-5685-b7cc-a7c27d20b3b9	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/bole/1105-3-bedroom-house	Bole	Bole	house	3	\N	\N	0.850	public_html	eligible	\N	\N	\N
8dbd30f3-e5d3-54fd-be58-de65482fc259	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/yeka/1103-5-bedroom-house	\N	\N	house	5	\N	\N	0.850	public_html	review	\N	\N	\N
9b8218a3-4cc0-5ae0-a6f0-b02c53e87a8c	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/nifas-silk-lafto/1095-4-bedroom-house	\N	\N	house	4	\N	\N	0.850	public_html	review	\N	\N	\N
78f8cb77-e4b8-537a-9e8e-b919ce79eab3	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/nifas-silk-lafto/1056-4-bed-house	\N	\N	house	4	\N	\N	0.850	public_html	review	\N	\N	\N
b0aebf89-d612-5f6c-a331-52af0e4124d5	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/bole/1044-5-bedroom-house	Bole	Bole	house	5	\N	\N	0.850	public_html	eligible	\N	\N	\N
8839bbb6-4d00-5d02-a6ed-1523e50a16cb	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/bole/1040-5-bedroom-house	Bole	Bole	house	5	\N	\N	0.850	public_html	eligible	\N	\N	\N
6701a371-3263-5ad9-8526-6805b6756d35	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/gullele/1039-4-bedroom-house	\N	\N	house	4	\N	\N	0.850	public_html	review	\N	\N	\N
9646407e-0b97-556f-bee5-d0f70b44fdc5	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/bole/1037-6-bedroom-house	Bole	Bole	house	6	\N	\N	0.850	public_html	eligible	\N	\N	\N
c269a023-da53-5451-a565-9bcec5b5fbe9	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/bole/1036-5-bed-house	Bole	Bole	house	5	\N	\N	0.850	public_html	eligible	\N	\N	\N
4615600e-36e5-597c-a1c5-683e21ea3593	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/bole/1033-4-bedroom-house	\N	\N	house	4	\N	\N	0.850	public_html	review	\N	\N	\N
6873442e-8f6c-5ea4-a0ba-d20976a9fd2a	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/bole/1032-4-bedroom-house	Bole	Bole	house	4	\N	\N	0.850	public_html	eligible	\N	\N	\N
ba2dd60c-f5c7-5c44-95f2-a97fd6b73fab	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/bole/1031-3-bedroom-house	Bole	Bole	house	3	\N	\N	0.850	public_html	eligible	\N	\N	\N
8a728546-d2e8-5145-a9ed-fa1887c7aa5f	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/nifas-silk-lafto/1030-4-bedroom-house	\N	\N	house	4	\N	\N	0.850	public_html	review	\N	\N	\N
82e35a95-33b5-5267-bc6b-487c42c43bfe	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/bole/1029-4-bedroom-house	Bole	Bole	house	4	\N	\N	0.850	public_html	eligible	\N	\N	\N
9398023d-76b6-53a2-b91c-b6c3754d968c	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/bole/1185-3-bedroom-house	Bole	Bole	house	3	\N	\N	0.850	public_html	eligible	\N	\N	\N
d86cfdd2-e496-57a7-9aed-8f18a6911fb2	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/kirkos/1182-2-bedroom-house	\N	\N	house	2	\N	\N	0.850	public_html	review	\N	\N	\N
7e803275-5549-5064-a48b-b955888e0768	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/yeka/1181-4-bedroom-house	\N	\N	house	4	\N	\N	0.850	public_html	review	\N	\N	\N
a2ee8a65-6f9d-5010-a823-0b58863e7020	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/bole/1177-5-bedroom-house	Bole	Bole	house	5	\N	\N	0.850	public_html	eligible	\N	\N	\N
0fb6889d-d850-59f6-b996-c16623864689	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/bole/1171-2-bedroom-house	Bole	Bole	house	2	\N	\N	0.850	public_html	eligible	\N	\N	\N
2069a478-de68-5ac2-b318-f02840c2059c	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/addis-ketema/1170-8-bedroom-house	\N	\N	house	8	\N	\N	0.850	public_html	review	\N	\N	\N
68629f54-3520-5394-b1b3-d4107e8d68c1	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/bole/1169-3-bedroom-house	Bole	Bole	house	3	\N	\N	0.850	public_html	eligible	\N	\N	\N
c1eb174d-256d-598a-94c2-e81bef5f1fac	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/bole/1168-3-bedroom-house	Bole	Bole	house	3	\N	\N	0.850	public_html	eligible	\N	\N	\N
d18fe643-48ed-5ece-9c04-d62026d27968	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/nifas-silk-lafto/1139-3-bedroom-house	\N	\N	house	3	\N	\N	0.850	public_html	review	\N	\N	\N
d1e63e5f-2a65-592a-8987-d35c53f755bb	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/bole/1138-4-bedroom-house	Bole	Bole	house	4	\N	\N	0.850	public_html	eligible	\N	\N	\N
2de66de0-ab82-55c5-8e70-5ea05737c9bc	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/akaky-kaliti/1133-6-bed-house	\N	\N	house	6	\N	\N	0.850	public_html	review	\N	\N	\N
ec4cd578-abd7-5005-a514-db9e70183cbb	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/akaky-kaliti/1132-6-bedroom-house	\N	\N	house	6	\N	\N	0.850	public_html	review	\N	\N	\N
edab3169-f9d9-5362-babb-236ccd029de4	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/kirkos/1129-4-bedroom-house	\N	\N	house	4	\N	\N	0.850	public_html	review	\N	\N	\N
3b6ea292-1c72-58d2-ad73-368e252f8b3b	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/kirkos/1128-3-bedroom-house	\N	\N	house	3	\N	\N	0.850	public_html	review	\N	\N	\N
25993cac-70f7-5cc0-aa8b-c5374807f465	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/bole/1127-4-bedroom-house	Bole	Bole	house	4	\N	\N	0.850	public_html	eligible	\N	\N	\N
b6baac86-fbc4-5e51-a1a5-d666be8fb5e9	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/bole/1124-5-bedroom-house	Bole	Bole	house	5	\N	\N	0.850	public_html	eligible	\N	\N	\N
46b0d946-4616-5427-8437-9f8e0619c35c	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/bole/1123-4-bedroom-house	Bole	Bole	house	4	\N	\N	0.850	public_html	eligible	\N	\N	\N
6df5fd89-6685-57a4-960d-50d10c9481ce	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/bole/1121-3-bedroom-house	Bole	Bole	house	3	\N	\N	0.850	public_html	eligible	\N	\N	\N
fac21a57-8550-50d7-8362-873d65e642fc	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/bole/1117-7-bedroom-house	Bole	Bole	house	7	\N	\N	0.850	public_html	eligible	\N	\N	\N
1f731b4c-1f5d-55b5-bdf9-c8fd1dd522de	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/bole/1114-5-bedroom-house	Bole	Bole	house	5	\N	\N	0.850	public_html	eligible	\N	\N	\N
c944fb6a-0432-5124-9155-9dbc0137983b	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/bole/1286-3-bedroom-house	Bole	Bole	house	3	\N	\N	0.850	public_html	eligible	\N	\N	\N
e8a5ebde-4fba-5cd3-a9e0-d1642925dbd0	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/bole/1285-4-bedroom-house	Bole	Bole	house	4	\N	\N	0.850	public_html	eligible	\N	\N	\N
a45176e5-fdf5-5f46-b2f4-ad6ae8c46698	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/bole/1282-4-bedroom-house	Bole	Bole	house	4	\N	\N	0.850	public_html	eligible	\N	\N	\N
5740459a-a5d8-52ae-b4dc-2d8ef9e9eb64	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/kirkos/1277-3-bedroom-house	\N	\N	house	3	\N	\N	0.850	public_html	review	\N	\N	\N
5ac67ef2-75c4-5ff2-85e3-ce6241714164	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/bole/1275-6-bedroom-house	Bole	Bole	house	6	\N	\N	0.850	public_html	eligible	\N	\N	\N
b879bf7b-38ef-5376-97a7-1d04cc645ef6	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/bole/1274-5-bedroom-house	Bole	Bole	house	5	\N	\N	0.850	public_html	eligible	\N	\N	\N
5a84d8fd-2bf1-5d05-a35a-4ec4e4320d65	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/nifas-silk-lafto/1262-4-bedroom-house	\N	\N	house	4	\N	\N	0.850	public_html	review	\N	\N	\N
8b08c512-5d44-5f50-8e7f-45ef9f656f3e	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/bole/1259-4-bedroom-house	\N	\N	house	4	\N	\N	0.850	public_html	review	\N	\N	\N
25f5dc98-0c8d-5e5d-9967-bcf52ab1b43b	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/bole/1257-4-bedroom-house	\N	\N	house	4	\N	\N	0.850	public_html	review	\N	\N	\N
f06648f7-68d9-52aa-899f-20e619a9fc61	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/jackros/1256-3-bedroom-house	\N	\N	house	3	\N	\N	0.850	public_html	review	\N	\N	\N
08bbacdb-ccd0-5d31-b400-72f981ae575a	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/bole/1254-3-bedroom-house	Bole	Bole	house	3	\N	\N	0.850	public_html	eligible	\N	\N	\N
3f251f67-251a-550e-9dc1-974d3bd8b675	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/addis-ketema/1252-4-bed-house	\N	\N	house	4	\N	\N	0.850	public_html	review	\N	\N	\N
658b7304-fb6b-5ffb-9fb0-59b0d8b6daf1	epc	https://ethiopiapropertycentre.com/for-rent/houses/addis-ababa/nifas-silk-lafto/1251-4-bedroom-house	Lafto	Lafto	house	4	\N	\N	0.850	public_html	eligible	\N	\N	\N
5b2b3b01-395b-581d-8af5-37bf0a6c87fc	addishomes	https://t.me/s/addishomeset#team-1	Bole	Bole	\N	1	\N	\N	0.700	manual	review	\N	Fully furnished, open kitchen, Wi-Fi, security.	\N
352f536d-c554-51d2-bec8-6435567fb7d3	addishomes	https://t.me/s/addishomeset#team-2	At 22	At 22	apartment	1	\N	\N	0.700	manual	eligible	\N	24/7 security and parking, 5th-floor unit.	\N
f0602ba4-3a00-5e83-b4a7-38a243dc77c4	addishomes	https://t.me/s/addishomeset#team-3	At 22	At 22	apartment	1	\N	\N	0.700	manual	eligible	\N	24/7 security and parking, 2nd-floor unit.	\N
34ba30fe-8985-5b75-bc54-4b46032a0bdb	addishomes	https://t.me/s/addishomeset#team-4	Bole Wollo Sefer	Bole Wollo Sefer	apartment	2	\N	\N	0.700	manual	eligible	\N	Fully furnished, elevator, internet, basement parking, CCTV and intercom.	\N
6a62cc08-da11-5452-9bb3-ecfb9cb1f25f	addishomes	https://t.me/s/addishomeset#team-5	Gerji	Gerji	apartment	1	\N	\N	0.700	manual	eligible	\N	Monthly rent stated in Telegram post.	\N
0c9b42c2-d6f0-5550-af76-7dbe370c4984	addishomes	https://t.me/s/addishomeset#team-6	CMC	Semit CMC	\N	1	\N	\N	0.700	manual	review	\N	Fully furnished.	\N
10bfb3bc-086e-549b-83d2-7a98af8ba2e4	addishomes	https://t.me/s/addishomeset#team-7	Figa	Figa Mebrat	\N	2	\N	\N	0.700	manual	review	\N	Fully furnished, lift, basement parking, generator, security, 24/7 water.	\N
4f2a3e38-46d2-5b1c-8199-8bffa0e887b6	addishomes	https://t.me/s/addishomeset#team-8	Summit	Summit 20 Meter	apartment	2	\N	\N	0.700	manual	eligible	\N	Fully furnished, elevator, backup generator, security, 24/7 water, two kitchens.	\N
31f87a95-e723-5290-97d3-25d683f490d7	addishomes	https://t.me/s/addishomeset#team-9	Figa	Figa	apartment	3	\N	\N	0.700	manual	eligible	\N	Elevator, security, basement parking, generator.	\N
4b343376-b529-5a02-af25-d95cad57d3df	addishomes	https://t.me/s/addishomeset#team-10	22 / Adey Abeba Stadium	22 / Adey Abeba Stadium	\N	2	\N	\N	0.700	manual	review	\N	Fully furnished, two bathrooms, open kitchen, parking.	\N
2e6a966a-282f-5277-ad91-f3f16afe0ac7	addishomes	https://t.me/s/addishomeset#team-11	Bole Bulbula	Bole Bulbula	apartment	2	\N	\N	0.700	manual	eligible	\N	Unfurnished, two bathrooms, bathtub and shower, maid's room, kitchen, underground parking.	\N
f948a035-9dc4-5a57-8373-bc395b669b73	addishomes	https://t.me/s/addishomeset#team-12	CMC	Semit CMC	\N	2	\N	\N	0.700	manual	review	\N	Fully furnished.	\N
ad888c2c-6405-51aa-9852-c2d16a29d9fb	addishomes	https://t.me/s/addishomeset#team-13	CMC	CMC Tsehay Real Estate	\N	2	\N	\N	0.700	manual	review	\N	Fully furnished, elevator, compound security, 24/7 water.	\N
741951cb-a8d5-5a49-9576-ecb22ac52bb3	addishomes	https://t.me/s/addishomeset#team-14	Summit	Summit Feyel Bet	apartment	3	\N	\N	0.700	manual	eligible	\N	Second floor, water supply, security.	\N
5ab3ff31-0212-5955-8cfb-b74553fac696	addishomes	https://t.me/s/addishomeset#team-15	Bole Bulbula	Bole Bulbula	\N	1	\N	\N	0.700	manual	review	\N	Fully furnished.	\N
256b41f5-20f7-5ad0-90c8-7b27de06d57b	addishomes	https://t.me/s/addishomeset#team-16	Bole Bulbula	Bole Bulbula	\N	2	\N	\N	0.700	manual	review	\N	Fully furnished.	\N
d0033771-3ac7-5a80-bfb2-bf9b7e75cc94	addishomes	https://t.me/s/addishomeset#team-17	Bole Dembel	Bole Dembel	\N	2	\N	\N	0.700	manual	review	\N	Fully furnished, elevator, generator, Wi-Fi, laundry, security.	\N
3f8d945b-e810-5cc4-a13f-758b92835302	addishomes	https://t.me/s/addishomeset#team-18	Bole Dembel	Bole Dembel	\N	3	\N	\N	0.700	manual	review	\N	Fully furnished, elevator, generator, Wi-Fi, laundry, security.	\N
4f8391b2-4387-56ce-9bbb-98dd0be73416	addishomes	https://t.me/s/addishomeset#team-19	Bole Dembel	Bole Dembel	\N	4	\N	\N	0.700	manual	review	\N	Fully furnished, elevator, generator, Wi-Fi, laundry, security.	\N
4bc61667-e4e1-54f9-9b07-8891f0cd002d	addishomes	https://t.me/s/addishomeset#team-20	Bole Medhanialem	Bole Medhanialem	apartment	2	\N	\N	0.700	manual	eligible	\N	Fully furnished, elevator, Wi-Fi, parking, 24/7 security.	\N
45898c84-3d1b-5868-8ad0-a2cf9a81e24f	kirayaddis_tg	https://t.me/s/KirayAddisApp?q=%23ethiopia#team-21	Kore Square	Kore Square	apartment	2	57.00	\N	0.700	manual	eligible	2	Wi-Fi, parking, air conditioning, private kitchen.	\N
878c3b39-97f6-5392-bb6f-6c59936d8cb2	kirayaddis_tg	https://t.me/s/KirayAddisApp?q=%23ethiopia#team-22	Jemo	Jemo	house	2	80.00	\N	0.700	manual	eligible	4	Advertised as approved and available.	\N
0289875e-6d50-5ddd-96a3-25761cfa794f	kirayaddis_tg	https://t.me/s/KirayAddisApp?q=%23ethiopia#team-23	Sefera Garment	Sefera Garment	house	1	40.00	\N	0.700	manual	eligible	\N	Ground-floor unit, water, shower and electricity stated.	\N
ba1990ba-9cff-5f85-8eae-3e563ae0a700	kirayaddis_tg	https://t.me/s/KirayAddisApp?q=%23ethiopia#team-24	Bole Matemia	Bole Matemia	apartment	2	145.00	\N	0.700	manual	eligible	3	11th floor, parking, fitted kitchen, servant room, store, laundry, balcony, lift, generator, CCTV.	\N
2ba01272-46dd-597c-89a0-8fb526b00f8a	kirayaddis_tg	https://t.me/s/KirayAddisApp?q=%23ethiopia#team-25	Abem / Yetebaberut	Abem / Yetebaberut	house	1	65.00	\N	0.700	manual	eligible	2	Advertised as available and in good condition.	\N
95b1b6ce-fb06-571b-94de-4c9108ecd8a7	kirayaddis_tg	https://t.me/s/KirayAddisApp?q=%23ethiopia#team-26	Haile Garment	Haile Garment	apartment	1	30.00	\N	0.700	manual	eligible	\N	Studio 1-class unit, advertised as available.	\N
29bda81e-e605-5575-aff8-96c6cf293629	kirayaddis_tg	https://t.me/s/KirayAddisApp?q=%23ethiopia#team-27	Lafto	Lafto	apartment	\N	\N	\N	0.700	manual	review	\N	Own kitchen with cabinets, cupboard, water, second floor.	\N
b1e15dde-7e43-53aa-8674-41c44dd7def4	kirayaddis_tg	https://t.me/s/KirayAddisApp?q=%23ethiopia#team-28	Jemo	Jemo	house	\N	\N	\N	0.700	manual	review	\N	Private shower and toilet, first floor.	\N
e3c92a45-4354-5a63-877f-ab734db50fa4	kirayaddis_tg	https://t.me/s/KirayAddisApp?q=%23ethiopia#team-29	Lafto	Lafto	\N	\N	\N	\N	0.700	manual	review	\N	Second floor, shared shower and toilet.	\N
9a94e936-fbf0-5011-a464-19e190593af4	kirayaddis_tg	https://t.me/s/KirayAddisApp?q=%23ethiopia#team-30	Sefera Garment	Sefera Garment	house	1	\N	\N	0.700	manual	eligible	\N	One bedroom with living room, ready to move in.	\N
ebf060a8-7d55-5052-8521-c1450fb1e210	kiray	https://kiray.et/rent/apartments#team-31	Ayat	Ayat 49	apartment	2	59.00	\N	0.700	manual	eligible	\N	\N	\N
fbce9869-d8c8-52d5-b0f9-43da6d16f6e1	kiray	https://kiray.et/rent/apartments#team-32	Ayat	Ayat	apartment	2	77.00	\N	0.700	manual	eligible	\N	\N	\N
85f3121a-69d8-5b7b-b0cf-480460365815	kiray	https://kiray.et/rent/apartments#team-33	Wesen	Wesen	apartment	1	41.00	\N	0.700	manual	eligible	1	\N	\N
56726df5-1a1f-5f61-833e-31c77d52f593	kiray	https://kiray.et/rent/apartments#team-34	Ayat	Ayat	apartment	2	105.00	\N	0.700	manual	eligible	\N	\N	\N
95b3237e-20b0-54a2-a3cc-e92eb3fed860	kiray	https://kiray.et/rent/apartments#team-35	Summit	Summit	apartment	2	30.00	\N	0.700	manual	eligible	1	\N	\N
8b948fa3-6a08-5486-844c-c63959e9a78f	kiray	https://kiray.et/rent/apartments#team-36	Megenagna	Megenagna	apartment	2	\N	\N	0.700	manual	eligible	2	\N	\N
3e9afb16-0edb-5a0a-a65b-6da655af4970	kiray	https://kiray.et/rent/apartments#team-37	Koye Fiche	Koye Fiche	apartment	3	\N	\N	0.700	manual	eligible	\N	\N	\N
4fd45c85-9045-56e0-882d-f0a2eb5096f9	kiray	https://kiray.et/rent/apartments#team-38	Ayat	Ayat	apartment	3	160.00	\N	0.700	manual	eligible	2	\N	\N
b3397462-5d82-503a-9677-719132ce94e3	kiray	https://kiray.et/rent/apartments#team-39	Jemo	Jemo 1	apartment	1	\N	\N	0.700	manual	eligible	\N	\N	\N
c3801ca2-6812-519e-a16e-d62c3c84fac8	kiray	https://kiray.et/rent/apartments#team-40	Figa	Figa	apartment	3	115.00	\N	0.700	manual	eligible	\N	\N	\N
a4ced154-6a4f-5a88-9e9f-87545f186c3e	kiray	https://kiray.et/rent/apartments#team-41	Summit	Summit	apartment	2	\N	\N	0.700	manual	eligible	2	\N	\N
82e099eb-70e4-58d3-8d30-485b1d8beafc	kiray	https://kiray.et/rent/apartments#team-42	Summit	Summit	apartment	3	115.00	\N	0.700	manual	eligible	\N	\N	\N
04253a55-116b-51e0-be48-c261896096a6	kiray	https://kiray.et/rent/apartments#team-43	Figa	Figa	apartment	2	72.00	\N	0.700	manual	eligible	\N	\N	\N
5c2cf332-81d1-5535-bbb2-fb1948857996	kiray	https://kiray.et/rent/apartments#team-44	Figa	Figa	apartment	2	70.00	\N	0.700	manual	eligible	\N	\N	\N
79acd9e8-a630-5747-9b2a-fdd7cddd008a	kiray	https://kiray.et/rent/apartments#team-45	German Square	German Square	apartment	2	\N	\N	0.700	manual	eligible	\N	\N	\N
f9c5a440-705c-5da6-a051-e476a98314e0	kiray	https://kiray.et/rent/apartments#team-46	Figa	Figa	apartment	3	115.00	\N	0.700	manual	eligible	\N	\N	\N
f75f6ef9-a19c-5895-9830-3e4ab5128065	kiray	https://kiray.et/rent/apartments#team-47	Bole Bulbula	Bole Bulbula	apartment	3	\N	\N	0.700	manual	eligible	\N	\N	\N
bd6bc6c4-1fae-5988-8b4e-5dc143eafe87	kiray	https://kiray.et/rent/apartments#team-48	Megenagna	Megenagna	apartment	2	100.00	\N	0.700	manual	eligible	2	\N	\N
044e451d-57f0-502f-a225-6366409bc5ff	kiray	https://kiray.et/rent/apartments#team-49	Koye Fiche	Koye Fiche	apartment	2	\N	\N	0.700	manual	eligible	\N	\N	\N
7aaea3ea-617d-52a4-9460-012c2e233334	kiray	https://kiray.et/rent/apartments#team-50	Akaki	Akaki Kality	apartment	1	\N	\N	0.700	manual	eligible	\N	\N	\N
44a2c6a9-74c2-518f-9fca-1f29ce8c4f4a	kiray	https://kiray.et/rent/apartments#team-51	Bole Bulbula	Bole Bulbula	apartment	2	\N	\N	0.700	manual	eligible	\N	\N	\N
a7509184-e6d1-5f66-ade7-45327a619524	kiray	https://kiray.et/rent/apartments#team-52	Bole Bulbula	Bole Bulbula	apartment	3	\N	\N	0.700	manual	eligible	3	\N	\N
a2072e6d-2f37-5a46-9d56-b47605efccd9	kiray	https://kiray.et/rent/apartments#team-53	Zenebe Work	Zenebe Work	apartment	1	\N	\N	0.700	manual	eligible	\N	\N	\N
78b3351b-fd16-5db8-96b4-1e45117d30f3	kiray	https://kiray.et/rent/apartments#team-54	Ayat	Ayat	apartment	2	105.00	\N	0.700	manual	eligible	2	\N	\N
951b444e-aced-507f-af95-989915563c0a	kiray	https://kiray.et/rent/apartments#team-55	Megenagna	Megenagna	apartment	3	\N	\N	0.700	manual	eligible	1	\N	\N
c3e291f8-a21d-5f94-a481-d720920b6741	kiray	https://kiray.et/rent/apartments#team-56	Bole Arabsa	Bole Arabsa	apartment	2	\N	\N	0.700	manual	eligible	\N	\N	\N
8e947d6f-40b6-5f1c-bb76-67c0c654f93e	kiray	https://kiray.et/rent/apartments#team-57	Ayat	Ayat	apartment	3	105.00	\N	0.700	manual	eligible	2	\N	\N
14308b41-1fbb-5dbb-84bc-70940fb2a46e	kiray	https://kiray.et/rent/apartments#team-58	Welo Sefer	Welo Sefer	apartment	2	145.00	\N	0.700	manual	eligible	3	\N	\N
bc4437da-9d96-56c3-aee7-66bcd2333779	kiray	https://kiray.et/rent/apartments#team-59	Jemo	Jemo 1	apartment	2	94.00	\N	0.700	manual	eligible	\N	\N	\N
78a9052e-ef0e-5a01-90fc-dcb2af317fc7	kiray	https://kiray.et/rent/apartments#team-60	Lafto	Lafto	apartment	1	67.00	\N	0.700	manual	eligible	\N	\N	\N
06349807-eb88-5698-bddf-a9fec8b6dd41	kiray	https://kiray.et/rent/apartments#team-61	Bihere Tsige	Bihere Tsige	apartment	2	62.00	\N	0.700	manual	eligible	\N	\N	\N
74ac17b1-2d1e-5198-8975-7da2b19b2cf7	kiray	https://kiray.et/rent/apartments#team-62	Tor Hailoch	Tor Hailoch	apartment	2	65.00	\N	0.700	manual	eligible	\N	\N	\N
6ca81fa7-f5b9-59bb-90fd-28bd5992a01b	kiray	https://kiray.et/rent/apartments#team-63	6 Kilo	6 Kilo	apartment	3	87.00	\N	0.700	manual	eligible	\N	\N	\N
7caa0b75-9a38-5260-9df0-3827da69d0c8	kiray	https://kiray.et/rent/apartments#team-64	Sarbet	Sarbet	apartment	2	72.00	\N	0.700	manual	eligible	\N	\N	\N
163b14f1-10b2-5fb3-8982-864d3c54b96a	kiray	https://kiray.et/rent/apartments#team-65	Lideta	Lideta	apartment	2	68.00	\N	0.700	manual	eligible	\N	\N	\N
9b9cd35b-de91-5021-806f-52201a59ef4b	kiray	https://kiray.et/rent/apartments#team-66	Jemo	Jemo	apartment	14	500.00	\N	0.700	manual	review	\N	\N	\N
b2bd3b58-3051-53ba-a25b-d7c01d293c2d	kiray	https://kiray.et/rent/apartments#team-67	Lemi Kura	Lemikura	apartment	1	49.00	\N	0.700	manual	eligible	\N	\N	\N
6375f9c1-d32a-54bb-8200-4f33b4d1c6f5	kiray	https://kiray.et/rent/apartments#team-68	Bole	Bole	apartment	3	122.00	\N	0.700	manual	eligible	2	\N	\N
624a2620-cfcd-5f4c-bdf8-078672e3e979	kiray	https://kiray.et/rent/apartments#team-69	Arada	Arada	apartment	2	80.00	\N	0.700	manual	eligible	\N	\N	\N
268a271c-5668-5d9e-b340-8c9c29b86b42	kiray	https://kiray.et/rent/apartments#team-70	Mesalemiya	Mesalemiya	apartment	2	\N	\N	0.700	manual	eligible	\N	\N	\N
3b758e7d-2bec-5bae-9b52-985b7c299c88	kiray	https://kiray.et/rent/apartments#team-71	Summit	Summit	apartment	2	\N	\N	0.700	manual	eligible	\N	\N	\N
ae1e6532-bf55-5ce0-918a-a022215773ca	kiray	https://kiray.et/rent/apartments#team-72	Bole Arabsa	Bole Arabsa	apartment	2	\N	\N	0.700	manual	eligible	\N	\N	\N
6ad6d33c-288b-58aa-8708-4e878cdf1408	kiray	https://kiray.et/rent/apartments#team-73	Bole Bulbula	Bole Bulbula	apartment	2	\N	\N	0.700	manual	eligible	\N	\N	\N
88db13d8-43af-56fa-aec0-23e500e1bee9	kiray	https://kiray.et/rent/apartments#team-74	Ayat	Ayat	apartment	2	\N	\N	0.700	manual	eligible	\N	\N	\N
d1bd2198-1493-51c5-9c32-47e11ef29f26	kiray	https://kiray.et/rent/apartments#team-75	Kotebe	Kotebe	apartment	2	\N	\N	0.700	manual	eligible	\N	\N	\N
1da5fd47-047b-5233-bd07-be7f48815ce2	kiray	https://kiray.et/rent/apartments#team-76	CMC	CMC	apartment	2	\N	\N	0.700	manual	eligible	\N	\N	\N
c39f97de-defd-5667-99f8-9d9b41b0b25f	kiray	https://kiray.et/rent/apartments#team-77	Nifas Silk-Lafto	Nifas Silk-Lafto	apartment	3	\N	\N	0.700	manual	eligible	\N	\N	\N
596c9bb1-72a8-5cb8-aab5-55243db027f2	kiray	https://kiray.et/rent/apartments#team-78	Tor Hailoch	Tor Hailoch	apartment	3	\N	\N	0.700	manual	eligible	\N	\N	\N
02bf0f8e-cadf-5047-8b44-f0a1e12f1cb4	kiray	https://kiray.et/rent/apartments#team-79	Haile Garment	Haile Garment	apartment	1	\N	\N	0.700	manual	eligible	\N	\N	\N
1184c2ce-861d-5d03-ab3c-756a2d88461a	kiray	https://kiray.et/rent/apartments#team-80	Summit	Summit	apartment	3	\N	\N	0.700	manual	eligible	\N	\N	\N
67dac2f3-321d-5e4c-9411-7be240193437	kiray	https://kiray.et/rent/apartments#team-81	Piassa	Piassa	apartment	5	\N	\N	0.700	manual	eligible	\N	\N	\N
5b5776a5-a2e5-5ab4-80d8-d137ae306df1	kiray	https://kiray.et/rent/apartments#team-82	Summit	Summit	apartment	3	\N	\N	0.700	manual	eligible	\N	\N	\N
defc250c-fda4-5376-8c62-2c41fac2c26c	kiray	https://kiray.et/rent/apartments#team-83	4 Kilo	4 Kilo	apartment	1	\N	\N	0.700	manual	eligible	\N	\N	\N
660b5b84-287e-5ceb-af0c-26aa19847f18	kiray	https://kiray.et/rent/apartments#team-84	Ayat	Ayat	apartment	0	\N	\N	0.700	manual	eligible	\N	\N	\N
9f89a32b-3655-52c0-875f-ba927e0e657b	kiray	https://kiray.et/rent/apartments#team-85	Hayat	Hayat	apartment	3	\N	\N	0.700	manual	eligible	\N	\N	\N
8e81be5a-7031-5856-bb62-31775889c762	kiray	https://kiray.et/rent/apartments#team-86	Wesen	Wesen	apartment	2	\N	\N	0.700	manual	eligible	\N	\N	\N
5b937ad9-3f63-5913-a3d1-b7f8b9427484	kiray	https://kiray.et/rent/apartments#team-87	Gurd Shola	Gurd Shola	apartment	1	\N	\N	0.700	manual	eligible	\N	\N	\N
d6902753-c51d-5abc-bffa-d77f4f86bb57	kiray	https://kiray.et/rent/apartments#team-88	Bole Bulbula	Bole Bulbula	apartment	1	\N	\N	0.700	manual	eligible	\N	\N	\N
f8e77a50-68f1-51da-89a4-b8c17d5acb79	kiray	https://kiray.et/rent/apartments#team-89	Summit	Summit	apartment	3	\N	\N	0.700	manual	eligible	\N	\N	\N
6cb14c48-4b78-5094-a057-5af4d84ed161	kiray	https://kiray.et/rent/apartments#team-90	Wesen	Wesen	apartment	\N	\N	\N	0.700	manual	review	\N	\N	\N
a2540264-4687-52a1-a396-55d03eb22cc7	betdelala	https://betdelala.com/home-list/home-for-rent#team-91	Bole	Bole	apartment	0	71.00	\N	0.700	manual	review	1	Short description: Good one.	\N
679eb807-5f9c-5221-a7d3-679c9bbcf491	betdelala	https://betdelala.com/home-list/home-for-rent#team-92	Lemi Kura	Lemikura	apartment	2	76.00	\N	0.700	manual	eligible	1	40/60 condominium, sixth floor.	\N
5e3b7946-f4aa-51dc-92ee-4a9301e6dbd3	betdelala	https://betdelala.com/home-list/home-for-rent#team-93	Bole	Bole	apartment	3	105.00	\N	0.700	manual	eligible	2	40/60 condominium, second floor, parking.	\N
d3aa286f-3187-5514-97de-868e8d825c7d	betdelala	https://betdelala.com/home-list/home-for-rent#team-94	Nifas Silk-Lafto	Nifas Silk-Lafto	apartment	2	90.00	\N	0.700	manual	eligible	1	\N	\N
9fb423fd-010e-50fe-a8e2-fbfe7eb97ad5	betdelala	https://betdelala.com/home-list/home-for-rent#team-95	Lemi Kura	Lemikura	apartment	2	72.00	\N	0.700	manual	eligible	2	40/60 condominium, ninth floor.	\N
9ff7e61d-7889-5310-8f0c-06a4f71cf391	betdelala	https://betdelala.com/home-list/home-for-rent#team-96	Bole	Bole	apartment	1	16.00	\N	0.700	manual	eligible	1	Newly built, near taxi access.	\N
77c16c87-3ebf-5061-bcd1-2306a55d85bf	betdelala	https://betdelala.com/home-list/home-for-rent#team-97	Lemi Kura	Lemikura	\N	1	16.00	\N	0.700	manual	review	1	Single-class room.	\N
a1cd9543-35ee-5b34-939e-7eb74bff1261	betdelala	https://betdelala.com/home-list/home-for-rent#team-98	Lemi Kura	Lemikura	apartment	3	105.00	\N	0.700	manual	eligible	2	40/60 condominium, second floor.	\N
d4aaebd2-73a0-53e6-9b15-24a5af7ea087	betdelala	https://betdelala.com/home-list/home-for-rent#team-99	Lemi Kura	Lemikura	house	6	220.00	\N	0.700	manual	review	5	Modern G+2 with basement, fully furnished, security, CCTV.	\N
8960a16d-8a31-5c74-a6b3-cbc8944624d6	betdelala	https://betdelala.com/home-list/home-for-rent#team-100	Bole	Bole	apartment	2	76.00	\N	0.700	manual	eligible	1	40/60 condominium, 11th floor, kitchen cabinets.	\N
\.


--
-- Data for Name: sources; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.sources (code, name, homepage, kind) FROM stdin;
kirayaddis	KirayAddis	https://kirayaddis.com/	website
epc	Ethiopia Property Centre	https://ethiopiapropertycentre.com/	website
yourdelala	YourDelala Property	https://t.me/YourDelala_Property	telegram
betdelala	BetDelala	https://betdelala.com/	website
kiray	Kiray	https://kiray.et/	website
addishomes	ADDIS HOMES	https://t.me/addishomeset	telegram
kirayaddis_tg	KirayAddis Telegram	https://t.me/KirayAddisApp	telegram
\.


--
-- Name: alembic_version alembic_version_pkc; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.alembic_version
    ADD CONSTRAINT alembic_version_pkc PRIMARY KEY (version_num);


--
-- Name: area_aliases area_aliases_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.area_aliases
    ADD CONSTRAINT area_aliases_pkey PRIMARY KEY (alias);


--
-- Name: areas areas_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.areas
    ADD CONSTRAINT areas_pkey PRIMARY KEY (name);


--
-- Name: dataset_snapshots dataset_snapshots_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.dataset_snapshots
    ADD CONSTRAINT dataset_snapshots_pkey PRIMARY KEY (id);


--
-- Name: dataset_snapshots dataset_snapshots_version_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.dataset_snapshots
    ADD CONSTRAINT dataset_snapshots_version_key UNIQUE (version);


--
-- Name: duplicate_decisions duplicate_decisions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.duplicate_decisions
    ADD CONSTRAINT duplicate_decisions_pkey PRIMARY KEY (candidate_id);


--
-- Name: listing_observations listing_observations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.listing_observations
    ADD CONSTRAINT listing_observations_pkey PRIMARY KEY (listing_id, snapshot_id);


--
-- Name: listings listings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.listings
    ADD CONSTRAINT listings_pkey PRIMARY KEY (id);


--
-- Name: listings listings_source_url_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.listings
    ADD CONSTRAINT listings_source_url_key UNIQUE (source_url);


--
-- Name: sources sources_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sources
    ADD CONSTRAINT sources_pkey PRIMARY KEY (code);


--
-- Name: listings_segment_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX listings_segment_idx ON public.listings USING btree (area, bedrooms, property_type, review_status);


--
-- Name: listings_source_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX listings_source_idx ON public.listings USING btree (source_code);


--
-- Name: observations_snapshot_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX observations_snapshot_idx ON public.listing_observations USING btree (snapshot_id);


--
-- Name: area_aliases area_aliases_area_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.area_aliases
    ADD CONSTRAINT area_aliases_area_fkey FOREIGN KEY (area) REFERENCES public.areas(name);


--
-- Name: dataset_snapshots dataset_snapshots_source_code_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.dataset_snapshots
    ADD CONSTRAINT dataset_snapshots_source_code_fkey FOREIGN KEY (source_code) REFERENCES public.sources(code);


--
-- Name: duplicate_decisions duplicate_decisions_candidate_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.duplicate_decisions
    ADD CONSTRAINT duplicate_decisions_candidate_id_fkey FOREIGN KEY (candidate_id) REFERENCES public.listings(id);


--
-- Name: duplicate_decisions duplicate_decisions_canonical_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.duplicate_decisions
    ADD CONSTRAINT duplicate_decisions_canonical_id_fkey FOREIGN KEY (canonical_id) REFERENCES public.listings(id);


--
-- Name: listing_observations listing_observations_listing_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.listing_observations
    ADD CONSTRAINT listing_observations_listing_id_fkey FOREIGN KEY (listing_id) REFERENCES public.listings(id);


--
-- Name: listing_observations listing_observations_snapshot_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.listing_observations
    ADD CONSTRAINT listing_observations_snapshot_id_fkey FOREIGN KEY (snapshot_id) REFERENCES public.dataset_snapshots(id);


--
-- Name: listings listings_area_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.listings
    ADD CONSTRAINT listings_area_fkey FOREIGN KEY (area) REFERENCES public.areas(name);


--
-- Name: listings listings_source_code_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.listings
    ADD CONSTRAINT listings_source_code_fkey FOREIGN KEY (source_code) REFERENCES public.sources(code);


--
-- PostgreSQL database dump complete
--

\unrestrict FtBCyIk8d8eYfvC959dxYd0A5Toc80pUQFqnAG4cOE48WDMn0X9G203rbnu1Pqx

