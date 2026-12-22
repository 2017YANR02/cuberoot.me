'use client';
import './practice-services';
import './lsll/trainer-set';
import { configurePracticeUI } from '@cuberoot/timer-ui/practice/PracticeHost';
import Link from '@/components/AppLink';
import PageBackLink from '@/components/PageBackLink';
import Sq1ToolNav from '@/components/Sq1ToolNav';
import { CaseThumb } from '@/components/CaseThumb';
import { VisualCube } from '@/components/VisualCube';
import { Spinner } from '@/components/Spinner/Spinner';
import { ClientLoadStatus } from '@/components/StartupStatus';
import { ListSelect } from '@/components/ListSelect';
import { useSettings } from '@/app/[lang]/timer/_lib/settings';
import { useTrainingParams, useTrainingRouter, useTrainingHost, useTrainingSearchParams, useTrainingQueryState } from './training-host';

configurePracticeUI({
  Link, PageBackLink, Sq1ToolNav, CaseThumb, VisualCube, Spinner, ClientLoadStatus, ListSelect,
  useSettings, useTrainingParams, useTrainingRouter, useTrainingHost,
  useTrainingSearchParams, useTrainingQueryState,
});
