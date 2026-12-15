
int kairo_unity_util_StreamUtil__ReadVersion(int *param_1)

{
  bool bVar1;
  bool bVar2;
  int iVar3;
  int iVar4;
  undefined4 uVar5;
  int iVar6;
  uint uVar7;
  int iVar8;
  
  if (DAT_11157fff == '\0') {
    thunk_FUN_10123820(&DAT_11100e48);
    thunk_FUN_10123820(&DAT_110ed9ec);
    DAT_11157fff = '\x01';
  }
  if (*(int *)(DAT_11100e48 + 0x74) == 0) {
    il2cpp_runtime_class_init(DAT_11100e48);
  }
  iVar6 = *(int *)(*(int *)(DAT_11100e48 + 0x5c) + 0x10);
  if ((iVar6 != 0) && (iVar6 = *(int *)(iVar6 + 0xc), param_1 != (int *)0x0)) {
    iVar3 = (**(code **)(*param_1 + 0xe4))(param_1,*(undefined4 *)(*param_1 + 0xe8));
    if (iVar6 + 4 <= iVar3) {
      (**(code **)(*param_1 + 0xf4))(param_1,3,*(undefined4 *)(*param_1 + 0xf8));
      if (*(int *)(DAT_11100e48 + 0x74) == 0) {
        il2cpp_runtime_class_init(DAT_11100e48);
      }
      uVar7 = 0;
      iVar3 = kairo_unity_util_StreamUtil__Read(param_1,3,0);
      iVar6 = DAT_11100e48;
      bVar2 = true;
      while( true ) {
        bVar1 = bVar2;
        if (*(int *)(iVar6 + 0x74) == 0) {
          il2cpp_runtime_class_init(iVar6);
          iVar6 = DAT_11100e48;
        }
        iVar4 = *(int *)(*(int *)(iVar6 + 0x5c) + 0x10);
        if (iVar4 == 0) goto LAB_108639ce;
        if (*(int *)(iVar4 + 0xc) <= (int)uVar7) {
          if (bVar1) {
            if (*(int *)(iVar6 + 0x74) == 0) {
              il2cpp_runtime_class_init(iVar6);
              iVar6 = DAT_11100e48;
            }
            if (DAT_11157fc9 == '\0') {
              thunk_FUN_10123820(&DAT_11100e48);
              DAT_11157fc9 = '\x01';
              iVar6 = DAT_11100e48;
            }
            if (*(int *)(iVar6 + 0x74) == 0) {
              il2cpp_runtime_class_init(iVar6);
            }
            uVar5 = kairo_unity_util_StreamUtil__Read(param_1,4,0);
            iVar6 = kairo_unity_util_EncodeUtil__ByteAryToInt(uVar5,1,0);
            if ((-1 < iVar6) && (iVar6 < 0x3e9)) goto LAB_10863992;
          }
          (**(code **)(*param_1 + 0x11c))(param_1,*(undefined4 *)(*param_1 + 0x120));
          goto LAB_10863990;
        }
        if (*(int *)(iVar6 + 0x74) == 0) {
          il2cpp_runtime_class_init(iVar6);
          iVar6 = DAT_11100e48;
        }
        iVar4 = *(int *)(*(int *)(iVar6 + 0x5c) + 0x10);
        if (iVar4 == 0) goto LAB_108639ce;
        if (*(uint *)(iVar4 + 0xc) <= uVar7) break;
        if (iVar3 == 0) goto LAB_108639ce;
        if (*(uint *)(iVar3 + 0xc) <= uVar7) break;
        iVar4 = iVar4 + uVar7;
        iVar8 = iVar3 + uVar7;
        uVar7 = uVar7 + 1;
        bVar2 = false;
        if (*(char *)(iVar4 + 0x10) == *(char *)(iVar8 + 0x10)) {
          bVar2 = bVar1;
        }
      }
                    /* WARNING: Subroutine does not return */
      thunk_FUN_10148f50();
    }
LAB_10863990:
    iVar6 = 0;
LAB_10863992:
    java_io_InputStream__PushVersion(param_1,iVar6,0);
    iVar6 = FUN_1010b010(DAT_110ed9ec);
    if (iVar6 != 0) {
      Steamworks_InteropHelp__TestIfPlatformSupported(iVar6,0);
      *(undefined4 *)(iVar6 + 8) = param_1;
      FUN_1010a9f0((undefined4 *)(iVar6 + 8),param_1);
      return iVar6;
    }
  }
LAB_108639ce:
                    /* WARNING: Subroutine does not return */
  thunk_FUN_10148f80();
}

