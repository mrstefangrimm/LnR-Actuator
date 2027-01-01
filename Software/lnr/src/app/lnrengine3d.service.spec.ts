import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NotLoadedObject } from 'threeobject';
import { beforeEach, describe, expect, it } from 'vitest';
import { LnrEngine3dService } from './lnrengine3d.service';

describe('LnrEngine3dService', () => {
  beforeEach(() => {
    if (!document.querySelector('base')) {
      const base = document.createElement('base');
      base.href = '/';
      document.head.appendChild(base);
    }
    TestBed.configureTestingModule({
      providers: [provideZonelessChangeDetection(), LnrEngine3dService],
    });
  });

  it('initializes all public LoadableObject fields to NotLoadedObject', () => {
    const service = TestBed.inject(LnrEngine3dService);
    const fields = [
      service.groupStaticCoverBlue,
      service.groupStaticCoverSilver,
      service.groupCarriageSilver,
      service.groupCarriageBlue,
      service.groupCarriageGold,
      service.groupCarriageAnthracite,
      service.groupServoArmGold,
      service.groupServoArmSilver,
      service.groupServoArmAnthracite,
      service.groupServoArmBlue,
      service.groupRotationWhite,
      service.groupRotationWood,
      service.groupRotationBlue,
      service.groupRotationSilver,
      service.groupExtensionArm,
    ];
    for (const field of fields) {
      expect(field).toBeInstanceOf(NotLoadedObject);
      expect(() => field.setVisible(true)).not.toThrow();
    }
    expect(() => service.setTransparent(true)).not.toThrow();
    expect(() => service.ngOnDestroy()).not.toThrow();
  });

  it('calculates positive content dimensions', () => {
    const size = LnrEngine3dService.calcContentSize();
    expect(size.width).toBeGreaterThan(0);
    expect(size.height).toBeGreaterThan(0);
  });
});
