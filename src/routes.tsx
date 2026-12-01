// The route table of the spec ("Information architecture"). Loaders fetch through src/api/;
// pages only present what they get.
import { type LoaderFunctionArgs, redirect, type RouteObject } from 'react-router';

import { NIET_BESCHIKBAAR_PAD } from './api/acties';
import { ApiError } from './api/client';
import {
  haalAannemers,
  haalDakisolatie,
  haalEnergielabel,
  haalKadaster,
  haalToestemming,
  haalToestemmingen,
  haalWoning,
  haalWoz,
} from './api/wonen';
import { LoadState } from './components/LoadState';
import { AannemerKiezenPage } from './pages/AannemerKiezenPage';
import { BeheerGegevensPage } from './pages/BeheerGegevensPage';
import { DakisolatiePage } from './pages/DakisolatiePage';
import { EnergielabelPage } from './pages/EnergielabelPage';
import { Hoofdinhoud } from './pages/Hoofdinhoud';
import { KadasterPage } from './pages/KadasterPage';
import { KoopwoningenPage, koopwoningenLoader } from './pages/KoopwoningenPage';
import { NietBeschikbaarPage } from './pages/NietBeschikbaarPage';
import { NietGevondenPage } from './pages/NietGevondenPage';
import { BEHEER_PAD } from './pages/paginaKader';
import { RouteFout } from './pages/RouteFout';
import { ToestemmingDetailPage } from './pages/ToestemmingDetailPage';
import { ToestemmingGegevenPage } from './pages/ToestemmingGegevenPage';
import { ToestemmingIngetrokkenPage, ingetrokkenLoader } from './pages/ToestemmingIngetrokkenPage';
import {
  ToestemmingIntrekkenPage,
  intrekkenAction,
  intrekkenLoader,
} from './pages/ToestemmingIntrekkenPage';
import { ToestemmingPage, toestemmingAction, toestemmingLoader } from './pages/ToestemmingPage';
import { WoningPage } from './pages/WoningPage';
import { WonenPage, wonenLoader } from './pages/WonenPage';
import { WozPage } from './pages/WozPage';

// A route parameter the path guarantees; its absence means the path did not match.
function parameter(params: LoaderFunctionArgs['params'], naam: string): string {
  const waarde = params[naam];
  if (!waarde) {
    throw new ApiError({ status: 404, title: 'Niet gevonden', burgerActie: 'Ga naar Wonen.' });
  }
  return waarde;
}

const woning = ({ params }: LoaderFunctionArgs) => parameter(params, 'woningId');

/** Shown while the first page's data loads, before anything else can render. */
export const eersteLaden = (
  <main>
    <LoadState tekst="Gegevens laden…" />
  </main>
);

export const routes: RouteObject[] = [
  {
    element: <Hoofdinhoud />,
    hydrateFallbackElement: eersteLaden,
    children: [
      {
        errorElement: <RouteFout />,
        children: [
          { path: '/', loader: () => redirect('/nl/wonen') },
          { path: '/nl/wonen', loader: wonenLoader, element: <WonenPage /> },
          {
            path: '/nl/wonen/koopwoningen',
            loader: () => koopwoningenLoader(),
            element: <KoopwoningenPage />,
          },
          {
            path: '/nl/wonen/koopwoningen/:woningId',
            loader: (args) => haalWoning(woning(args)),
            element: <WoningPage />,
          },
          {
            path: '/nl/wonen/koopwoningen/:woningId/kadaster',
            loader: (args) => haalKadaster(woning(args)),
            element: <KadasterPage />,
          },
          {
            path: '/nl/wonen/koopwoningen/:woningId/woz',
            loader: (args) => haalWoz(woning(args)),
            element: <WozPage />,
          },
          {
            path: '/nl/wonen/koopwoningen/:woningId/energielabel',
            loader: (args) => haalEnergielabel(woning(args)),
            element: <EnergielabelPage />,
          },
          {
            path: '/nl/wonen/koopwoningen/:woningId/energielabel/dakisolatie',
            loader: (args) => haalDakisolatie(woning(args)),
            element: <DakisolatiePage />,
          },
          {
            path: '/nl/wonen/koopwoningen/:woningId/energielabel/dakisolatie/aannemer',
            loader: (args) => haalAannemers(woning(args)),
            element: <AannemerKiezenPage />,
          },
          {
            path: '/nl/wonen/koopwoningen/:woningId/energielabel/dakisolatie/toestemming',
            loader: (args) => toestemmingLoader(woning(args), new URL(args.request.url)),
            action: async (args) => toestemmingAction(woning(args), await args.request.formData()),
            element: <ToestemmingPage />,
          },
          {
            path: '/nl/wonen/koopwoningen/:woningId/energielabel/dakisolatie/toestemming/:kenmerk',
            loader: ({ params }) => haalToestemming(parameter(params, 'kenmerk')),
            element: <ToestemmingGegevenPage />,
          },
          {
            path: BEHEER_PAD,
            loader: () => haalToestemmingen(),
            element: <BeheerGegevensPage />,
          },
          {
            path: `${BEHEER_PAD}/:kenmerk`,
            loader: ({ params }) => haalToestemming(parameter(params, 'kenmerk')),
            element: <ToestemmingDetailPage />,
          },
          {
            path: `${BEHEER_PAD}/:kenmerk/intrekken`,
            loader: ({ params }) => intrekkenLoader(parameter(params, 'kenmerk')),
            action: ({ params }) => intrekkenAction(parameter(params, 'kenmerk')),
            element: <ToestemmingIntrekkenPage />,
          },
          {
            path: `${BEHEER_PAD}/:kenmerk/ingetrokken`,
            loader: ({ params }) => ingetrokkenLoader(parameter(params, 'kenmerk')),
            element: <ToestemmingIngetrokkenPage />,
          },
          { path: NIET_BESCHIKBAAR_PAD, element: <NietBeschikbaarPage /> },
          { path: '*', element: <NietGevondenPage /> },
        ],
      },
    ],
  },
];
