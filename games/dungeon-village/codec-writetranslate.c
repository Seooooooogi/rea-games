
void kairo_unity_util_StreamUtil__WriteTranslate(int param_1)

{
  undefined1 *puVar1;
  char cVar2;
  int iVar3;
  undefined4 uVar4;
  undefined4 uVar5;
  undefined4 *puVar6;
  int iVar7;
  undefined1 local_60 [24];
  undefined4 local_48;
  undefined4 uStack_44;
  undefined4 uStack_40;
  undefined4 uStack_3c;
  undefined8 local_38;
  undefined4 local_30;
  undefined4 *local_2c;
  int local_24;
  undefined4 local_20;
  undefined4 local_1c;
  undefined4 local_18;
  undefined1 *local_14;
  void *pvStack_10;
  undefined1 *puStack_c;
  undefined4 local_8;
  
  local_8 = 0xffffffff;
  puStack_c = &LAB_10dd64ed;
  pvStack_10 = ExceptionList;
  local_14 = &stack0xffffff94;
  ExceptionList = &pvStack_10;
  puVar1 = &stack0xffffff94;
  if (DAT_11157ffd == '\0') {
    ExceptionList = &pvStack_10;
    thunk_FUN_10123820(&DAT_110f404c);
    thunk_FUN_10123820(&DAT_110f8874);
    thunk_FUN_10123820(&DAT_110f88a0);
    thunk_FUN_10123820(&DAT_110f87a8);
    thunk_FUN_10123820(&DAT_110f8970);
    thunk_FUN_10123820(&DAT_111036f4);
    thunk_FUN_10123820(&DAT_11102fb0);
    thunk_FUN_10123820(&DAT_11102fdc);
    thunk_FUN_10123820(&DAT_11103008);
    thunk_FUN_10123820(&DAT_110f77b4);
    thunk_FUN_10123820(&DAT_110f1134);
    thunk_FUN_10123820(&DAT_110f1160);
    thunk_FUN_10123820(&DAT_110fb6f4);
    thunk_FUN_10123820(&DAT_110fe990);
    thunk_FUN_10123820(&DAT_11100e48);
    thunk_FUN_10123820(&DAT_11100ef8);
    thunk_FUN_10123820(&DAT_11100ecc);
    thunk_FUN_10123820(&DAT_110ee32c);
    thunk_FUN_10123820(&DAT_110ed9c4);
    thunk_FUN_10123820(&DAT_110ea2d4);
    thunk_FUN_10123820(&DAT_110fc0d8);
    thunk_FUN_10123820(&DAT_110fbf4c);
    thunk_FUN_10123820(&DAT_110fbf78);
    thunk_FUN_10123820(&DAT_110f3ac0);
    thunk_FUN_10123820(&DAT_110fc7b8);
    thunk_FUN_10123820(&DAT_11103020);
    thunk_FUN_10123820(&DAT_111030a4);
    thunk_FUN_10123820(&DAT_110e9b78);
    thunk_FUN_10123820(&DAT_110f3d0c);
    thunk_FUN_10123820(&DAT_111027e0);
    thunk_FUN_10123820(&DAT_110ff138);
    thunk_FUN_10123820(&DAT_110fb91c);
    DAT_11157ffd = '\x01';
    puVar1 = local_14;
  }
  local_14 = puVar1;
  if (*(int *)(DAT_110f404c + 0x74) == 0) {
    il2cpp_runtime_class_init(DAT_110f404c);
  }
  if (*(char *)(*(int *)(DAT_110f404c + 0x5c) + 0x28) != '\0') {
    if (*(int *)(DAT_11100e48 + 0x74) == 0) {
      il2cpp_runtime_class_init(DAT_11100e48);
    }
    if (*(char *)(*(int *)(DAT_11100e48 + 0x5c) + 0xc) == '\0') {
      ExceptionList = pvStack_10;
      return;
    }
    if (*(int *)(DAT_11100e48 + 0x74) == 0) {
      il2cpp_runtime_class_init(DAT_11100e48);
    }
    if (**(int **)(DAT_11100e48 + 0x5c) == 0) {
      iVar3 = FUN_1010b010(DAT_111036f4);
      if (iVar3 == 0) goto LAB_10868bcc;
      System_Collections_Generic_Dictionary<ValueTuple<object,_object>,_object>___ctor
                (iVar3,DAT_110f87a8);
      if (*(int *)(DAT_11100e48 + 0x74) == 0) {
        il2cpp_runtime_class_init(DAT_11100e48);
      }
      **(int **)(DAT_11100e48 + 0x5c) = iVar3;
      FUN_1010a9f0(*(undefined4 *)(DAT_11100e48 + 0x5c),iVar3);
      iVar3 = FUN_1010b010(DAT_111036f4);
      if (iVar3 == 0) goto LAB_10868bcc;
      System_Collections_Generic_Dictionary<ValueTuple<object,_object>,_object>___ctor
                (iVar3,DAT_110f87a8);
      *(int *)(*(int *)(DAT_11100e48 + 0x5c) + 4) = iVar3;
      FUN_1010a9f0(*(int *)(DAT_11100e48 + 0x5c) + 4,iVar3);
    }
    if ((param_1 != 0) && (*(int *)(param_1 + 8) < 0x80)) {
      if (*(int *)(DAT_110fe990 + 0x74) == 0) {
        il2cpp_runtime_class_init(DAT_110fe990);
      }
      cVar2 = System_Text_RegularExpressions_Regex__IsMatch(param_1,DAT_111027e0,0);
      if ((((cVar2 != '\0') &&
           (cVar2 = System_String__StartsWith(param_1,DAT_110f3ac0,0), cVar2 == '\0')) &&
          (cVar2 = System_String__StartsWith(param_1,DAT_110f3d0c,0), cVar2 == '\0')) &&
         (cVar2 = System_String__StartsWith(param_1,DAT_110ff138,0), cVar2 == '\0')) {
        iVar3 = System_String__Replace(param_1,DAT_110fc7b8,DAT_110fc0d8,0);
        if (((iVar3 != 0) &&
            (iVar3 = System_String__Replace(iVar3,DAT_110fc0d8,DAT_11103020,0), iVar3 != 0)) &&
           (iVar3 = System_String__Replace(iVar3,DAT_110fbf78,DAT_111030a4,0), iVar3 != 0)) {
          uVar4 = System_String__Replace(iVar3,DAT_110fbf4c,DAT_110fb91c,0);
          if (*(int *)(DAT_11100e48 + 0x74) == 0) {
            il2cpp_runtime_class_init(DAT_11100e48);
          }
          if (**(int **)(DAT_11100e48 + 0x5c) != 0) {
            cVar2 = System_Collections_Generic_Dictionary<char,_object>__ContainsKey
                              (**(int **)(DAT_11100e48 + 0x5c),uVar4,DAT_110f8874);
            if (cVar2 != '\0') {
              ExceptionList = pvStack_10;
              return;
            }
            if (*(int *)(DAT_11100e48 + 0x74) == 0) {
              il2cpp_runtime_class_init(DAT_11100e48);
            }
            iVar3 = *(int *)(*(int *)(DAT_11100e48 + 0x5c) + 4);
            if (iVar3 != 0) {
              cVar2 = System_Collections_Generic_Dictionary<char,_object>__ContainsKey
                                (iVar3,uVar4,DAT_110f8874);
              if (cVar2 != '\0') {
                ExceptionList = pvStack_10;
                return;
              }
              local_18 = *(undefined4 *)(param_1 + 8);
              uVar5 = System_Int32__ToString(&local_18,0);
              uVar5 = System_String__Concat(uVar5,DAT_110e9b78,uVar4,0);
              if (*(int *)(DAT_110fb6f4 + 0x74) == 0) {
                il2cpp_runtime_class_init(DAT_110fb6f4);
              }
              kairo_unity_util_Log__Info(uVar5,0,0);
              if (*(int *)(DAT_11100e48 + 0x74) == 0) {
                il2cpp_runtime_class_init(DAT_11100e48);
              }
              if (**(int **)(DAT_11100e48 + 0x5c) != 0) {
                System_Collections_Generic_Dictionary<char,_object>__set_Item
                          (**(int **)(DAT_11100e48 + 0x5c),uVar4,uVar4,DAT_110f8970);
                iVar3 = *(int *)(*(int *)(DAT_11100e48 + 0x5c) + 4);
                if (iVar3 != 0) {
                  System_Collections_Generic_Dictionary<char,_object>__set_Item
                            (iVar3,uVar4,uVar4,DAT_110f8970);
                  iVar3 = FUN_1010b010(DAT_11100ef8);
                  if (iVar3 != 0) {
                    System_Text_StringBuilder___ctor(iVar3,0);
                    local_24 = iVar3;
                    if (**(int **)(DAT_11100e48 + 0x5c) != 0) {
                      puVar6 = (undefined4 *)
                               System_Collections_Generic_Dictionary<char,_object>__GetEnumerator
                                         (local_60,**(int **)(DAT_11100e48 + 0x5c),DAT_110f88a0);
                      local_30 = 0;
                      local_48 = *puVar6;
                      uStack_44 = puVar6[1];
                      uStack_40 = puVar6[2];
                      uStack_3c = puVar6[3];
                      local_38 = *(undefined8 *)(puVar6 + 4);
                      local_8 = 1;
                      local_2c = &local_48;
                      while (cVar2 = System_Collections_Generic_Dictionary_Enumerator<object,_object>__MoveNext
                                               (&local_48,DAT_11102fdc), cVar2 != '\0') {
                        local_20 = uStack_3c;
                        local_1c = (undefined4)local_38;
                        iVar7 = System_Text_StringBuilder__get_Length(iVar3,0);
                        if (0 < iVar7) {
                          System_Text_StringBuilder__Append(iVar3,DAT_110fc0d8,0);
                        }
                        uVar4 = System_String__Concat(local_20,DAT_110fbf78,local_1c,0);
                        System_Text_StringBuilder__Append(iVar3,uVar4,0);
                      }
                      local_8 = 0xffffffff;
                      Steamworks_InteropHelp__TestIfPlatformSupported(&local_48,DAT_11102fb0);
                      local_8 = 0xffffffff;
                      FUN_10868a09();
                      return;
                    }
                  }
                }
              }
            }
          }
        }
LAB_10868bcc:
                    /* WARNING: Subroutine does not return */
        thunk_FUN_10148f80();
      }
    }
  }
  ExceptionList = pvStack_10;
  return;
}

